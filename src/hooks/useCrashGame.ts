"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

export interface GameResult {
  betAmount: number;
  cashOutMultiplier: number | null;
  crashPoint: number;
  outcome: "cashed_out" | "crashed";
  payout: number; // Net change in balance
  timestamp: string;
}

export type GameState = "betting" | "running" | "crashed" | "cashed_out";

interface SmokeParticle {
  id: number;
  offsetFromRocketX: number; // Initial horizontal offset from rocket center
  offsetFromRocketY: number; // Initial vertical offset from rocket center (bottom)
  opacity: number;
  size: number; // Diameter of the smoke particle
  createdAt: DOMHighResTimeStamp;
}

// Constants for smoke particle animation
const SMOKE_GEN_INTERVAL_MS = 50; // How often a new smoke particle is generated
const SMOKE_LIFETIME_MS = 800; // How long a smoke particle lasts
const SMOKE_INITIAL_SIZE = 8; // Starting size in pixels
const SMOKE_FINAL_SIZE = 25; // Ending size in pixels
const SMOKE_INITIAL_OPACITY = 0.6; // Starting opacity
const SMOKE_DRIFT_X_MAX = 15; // Max horizontal drift from origin (pixels)
const SMOKE_DRIFT_Y_MAX = 30; // Max vertical drift downwards from origin (pixels)

export const useCrashGame = () => {
  const { user, updateBalance, globalSettings } = useAuth();
  const [betAmount, setBetAmount] = useState<number>(10);
  const [gameState, setGameState] = useState<GameState>("betting");
  const [currentMultiplier, setCurrentMultiplier] = useState<number>(1.0);
  const [crashPoint, setCrashPoint] = useState<number>(0);
  const [cashedOutMultiplier, setCashedOutMultiplier] = useState<number | null>(null);
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [message, setMessage] = useState<string>("Place your bet and click Start!");

  // For GameOutcomeDisplay
  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0);
  const [lastGameMessage, setLastGameMessage] = useState<string>("");
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false);

  // Smoke trail states
  const [smokeParticles, setSmokeParticles] = useState<SmokeParticle[]>([]);
  const smokeParticleIdCounter = useRef(0);
  const lastSmokeGenTime = useRef<DOMHighResTimeStamp | null>(null);

  const animationFrameId = useRef<number | null>(null);
  const startTime = useRef<DOMHighResTimeStamp | null>(null);

  const resetGame = useCallback(() => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }
    setGameState("betting");
    setCurrentMultiplier(1.0);
    setCrashPoint(0);
    setCashedOutMultiplier(null);
    setMessage("Place your bet and click Start!");
    startTime.current = null;
    setLastGameOutcome(null);
    setLastGamePayout(0);
    setLastGameBetAmount(0);
    setLastGameMessage("");
    setShowOutcomeDisplay(false);
    setSmokeParticles([]); // Reset smoke particles
    smokeParticleIdCounter.current = 0;
    lastSmokeGenTime.current = null;
  }, []);

  useEffect(() => {
    resetGame();
    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [resetGame]);

  const generateCrashPoint = useCallback(() => {
    const randomValue = Math.random();
    const rawCrashPoint = Math.max(1.01, 1 + Math.log(randomValue) / -0.02); 
    return parseFloat(rawCrashPoint.toFixed(2));
  }, []);

  const endGame = useCallback((outcome: "cashed_out" | "crashed", finalMultiplier: number, bet: number, crashAt: number, messageText: string) => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }

    let netChange = 0;
    if (outcome === "cashed_out") {
      const grossWinnings = bet * finalMultiplier;
      const profit = grossWinnings - bet;
      const houseEdgeFactor = 1 - (globalSettings.globalHouseEdge / 100);
      netChange = bet + (profit * houseEdgeFactor); // Original bet + profit after house edge
      updateBalance(netChange);
      toast.success(`Cashed out at ${finalMultiplier.toFixed(2)}x! Gained ${(netChange - bet).toLocaleString()} $FUN.`);
    } else { // crashed
      netChange = -bet;
      updateBalance(netChange);
      toast.error(`Crashed at ${crashAt.toFixed(2)}x! Lost ${bet.toLocaleString()} $FUN.`);
    }

    const newResult: GameResult = {
      betAmount: bet,
      cashOutMultiplier: outcome === "cashed_out" ? finalMultiplier : null,
      crashPoint: crashAt,
      outcome,
      payout: netChange,
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));

    setLastGameOutcome(outcome === "cashed_out" ? "cashed_out" : "lose");
    setLastGamePayout(netChange);
    setLastGameBetAmount(bet);
    setLastGameMessage(messageText);
    setShowOutcomeDisplay(true);
  }, [updateBalance, globalSettings.globalHouseEdge]);

  const startGame = useCallback(() => {
    if (!user) {
      toast.error("You must be logged in to play.");
      return;
    }
    if (betAmount <= 0 || isNaN(betAmount)) {
      toast.error("Bet amount must be positive.");
      return;
    }
    if (user.balance < betAmount) {
      toast.error("Insufficient funds.");
      return;
    }

    updateBalance(-betAmount); // Deduct bet immediately
    setLastGameBetAmount(betAmount); // Store for outcome display
    const newCrashPoint = generateCrashPoint();
    setCrashPoint(newCrashPoint);
    setGameState("running");
    setCurrentMultiplier(1.0);
    setCashedOutMultiplier(null);
    setMessage("Game is running... Cash out before it crashes!");
    startTime.current = performance.now();
    setSmokeParticles([]); // Clear smoke on new game start
    smokeParticleIdCounter.current = 0;
    lastSmokeGenTime.current = performance.now(); // Initialize for smoke generation

    const animateMultiplier = (timestamp: DOMHighResTimeStamp) => {
      if (!startTime.current) startTime.current = timestamp;
      const elapsed = timestamp - startTime.current;

      // Adjust speed based on multiplier for a more dynamic feel
      let speedFactor = 0.001; // Base speed
      if (currentMultiplier >= 2) speedFactor = 0.0008;
      if (currentMultiplier >= 5) speedFactor = 0.0006;
      if (currentMultiplier >= 10) speedFactor = 0.0004;

      const newMultiplier = 1 + elapsed * speedFactor; // Linear increase for simplicity

      if (newMultiplier >= newCrashPoint) {
        setCurrentMultiplier(newCrashPoint);
        setGameState("crashed");
        endGame("crashed", newCrashPoint, betAmount, newCrashPoint, `Crashed at ${newCrashPoint.toFixed(2)}x!`);
        return;
      }

      setCurrentMultiplier(parseFloat(newMultiplier.toFixed(2)));

      // Smoke particle generation and update
      if (gameState === "running") {
        // Generate new smoke particle
        if (lastSmokeGenTime.current === null || timestamp - lastSmokeGenTime.current > SMOKE_GEN_INTERVAL_MS) {
          setSmokeParticles(prev => {
            const newParticle: SmokeParticle = {
              id: smokeParticleIdCounter.current++,
              offsetFromRocketX: (Math.random() - 0.5) * 5, // Start very close to center
              offsetFromRocketY: 12 + (Math.random() * 5), // Start just below rocket (h-24 rocket, so 12px from center is bottom)
              opacity: SMOKE_INITIAL_OPACITY,
              size: SMOKE_INITIAL_SIZE,
              createdAt: timestamp,
            };
            return [...prev, newParticle];
          });
          lastSmokeGenTime.current = timestamp;
        }

        // Update existing smoke particles
        setSmokeParticles(prev => prev.map(p => {
          const age = timestamp - p.createdAt;
          if (age > SMOKE_LIFETIME_MS) return null; // Mark for removal

          const progress = age / SMOKE_LIFETIME_MS;
          const newOpacity = SMOKE_INITIAL_OPACITY * (1 - progress);
          const newSize = SMOKE_INITIAL_SIZE + (SMOKE_FINAL_SIZE - SMOKE_INITIAL_SIZE) * progress;
          
          // Drift outwards and downwards relative to its initial offset
          const driftY = SMOKE_DRIFT_Y_MAX * progress;
          const driftX = SMOKE_DRIFT_X_MAX * (Math.sin(progress * Math.PI) * (p.id % 2 === 0 ? 1 : -1)); // Sine wave for left/right drift

          return {
            ...p,
            opacity: newOpacity,
            size: newSize,
            offsetFromRocketY: p.offsetFromRocketY + driftY,
            offsetFromRocketX: p.offsetFromRocketX + driftX,
          };
        }).filter(p => p !== null) as SmokeParticle[]);
      } else if (gameState === "crashed" || gameState === "cashed_out") {
        // Fade out remaining smoke particles quickly when game ends
        setSmokeParticles(prev => prev.map(p => {
            const age = timestamp - p.createdAt;
            const progress = age / SMOKE_LIFETIME_MS;
            const newOpacity = p.opacity * (1 - progress * 2); // Fade out faster
            if (newOpacity <= 0.05) return null;
            return { ...p, opacity: newOpacity };
        }).filter(p => p !== null) as SmokeParticle[]);
      }

      animationFrameId.current = requestAnimationFrame(animateMultiplier);
    };

    animationFrameId.current = requestAnimationFrame(animateMultiplier);
  }, [user, betAmount, updateBalance, generateCrashPoint, endGame, currentMultiplier, gameState]);

  const cashOut = useCallback(() => {
    if (gameState !== "running") return;

    const finalMultiplier = currentMultiplier;
    setCashedOutMultiplier(finalMultiplier);
    setGameState("cashed_out");
    endGame("cashed_out", finalMultiplier, betAmount, crashPoint, `Cashed out at ${finalMultiplier.toFixed(2)}x!`);
  }, [gameState, currentMultiplier, betAmount, crashPoint, endGame]);

  return {
    // State
    betAmount,
    gameState,
    currentMultiplier,
    crashPoint,
    cashedOutMultiplier,
    gameResults,
    message,
    lastGameOutcome,
    lastGamePayout,
    lastGameBetAmount,
    lastGameMessage,
    showOutcomeDisplay,
    smokeParticles, // Expose smokeParticles
    // Actions
    setBetAmount,
    startGame,
    cashOut,
    resetGame,
  };
};