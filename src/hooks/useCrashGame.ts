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

  // Trail animation states
  const [trailPoints, setTrailPoints] = useState<{ multiplier: number, id: number }[]>([]);
  const trailIdCounter = useRef(0);
  const lastTrailPointTime = useRef<DOMHighResTimeStamp | null>(null);
  const TRAIL_INTERVAL_MS = 50; // Add a trail point every 50ms
  const MAX_TRAIL_POINTS = 30; // Keep a maximum of 30 trail points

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
    setTrailPoints([]); // Reset trail points
    trailIdCounter.current = 0;
    lastTrailPointTime.current = null;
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
    // A simple way to generate a crash point, ensuring it's at least 1.01x
    // More complex algorithms can be used for a more realistic distribution
    const randomValue = Math.random(); // 0 to 1
    // This formula makes lower multipliers more common, higher multipliers less common
    // Adjust the 0.02 and 1000 for desired distribution (e.g., 0.01 and 2000 for higher max)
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
    setTrailPoints([]); // Clear trail on new game start
    trailIdCounter.current = 0;
    lastTrailPointTime.current = performance.now(); // Initialize for trail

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

      // Add trail point
      if (lastTrailPointTime.current === null || timestamp - lastTrailPointTime.current > TRAIL_INTERVAL_MS) {
        setTrailPoints(prev => {
          const newTrailPoint = { multiplier: newMultiplier, id: trailIdCounter.current++ };
          const updatedTrail = [...prev, newTrailPoint];
          return updatedTrail.slice(-MAX_TRAIL_POINTS); // Keep only the last MAX_TRAIL_POINTS
        });
        lastTrailPointTime.current = timestamp;
      }

      animationFrameId.current = requestAnimationFrame(animateMultiplier);
    };

    animationFrameId.current = requestAnimationFrame(animateMultiplier);
  }, [user, betAmount, updateBalance, generateCrashPoint, endGame]);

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
    trailPoints, // Expose trailPoints
    // Actions
    setBetAmount,
    startGame,
    cashOut,
    resetGame,
  };
};