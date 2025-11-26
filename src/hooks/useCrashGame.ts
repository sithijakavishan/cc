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

export const TRAIL_INTERVAL_MS = 50; // Add a trail point every 50ms
export const MAX_TRAIL_POINTS = 30; // Keep a maximum of 30 trail points for the line
// The total duration shown on the graph is MAX_TRAIL_POINTS * TRAIL_INTERVAL_MS (e.g., 30 * 50ms = 1500ms = 1.5 seconds)

// Constant for exponential growth rate (A in e^(A*t))
// This value is chosen so that at ~1 second (1000ms), the multiplier is around 2x, similar to previous linear growth.
const EXPONENTIAL_GROWTH_RATE_A = 0.000693; // ln(2) / 1000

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

  // Line trail states
  const [multiplierHistory, setMultiplierHistory] = useState<number[]>([]);
  const lastTrailPointTime = useRef<DOMHighResTimeStamp | null>(null);

  // Screen shake state
  const [isShaking, setIsShaking] = useState(false);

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
    setMultiplierHistory([]); // Reset multiplier history
    lastTrailPointTime.current = null;
    setIsShaking(false); // Reset shake state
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
      setIsShaking(true); // Trigger screen shake on crash
      setTimeout(() => setIsShaking(false), 500); // Stop shaking after 0.5s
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
    setMultiplierHistory([1.0]); // Start history with initial multiplier
    lastTrailPointTime.current = performance.now(); // Initialize for trail
    setIsShaking(false); // Ensure not shaking at start

    const animateMultiplier = (timestamp: DOMHighResTimeStamp) => {
      if (!startTime.current) startTime.current = timestamp;
      const elapsed = timestamp - startTime.current;

      // Exponential multiplier growth: multiplier = e^(A * elapsed)
      const newMultiplier = Math.exp(EXPONENTIAL_GROWTH_RATE_A * elapsed);

      if (newMultiplier >= newCrashPoint) {
        setCurrentMultiplier(newCrashPoint);
        setGameState("crashed");
        endGame("crashed", newCrashPoint, betAmount, newCrashPoint, `Crashed at ${newCrashPoint.toFixed(2)}x!`);
        return;
      }

      setCurrentMultiplier(parseFloat(newMultiplier.toFixed(2)));

      // Add trail point to history
      if (lastTrailPointTime.current === null || timestamp - lastTrailPointTime.current > TRAIL_INTERVAL_MS) {
        setMultiplierHistory(prev => {
          const updatedHistory = [...prev, newMultiplier];
          return updatedHistory.slice(-MAX_TRAIL_POINTS); // Keep only the last MAX_TRAIL_POINTS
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
    multiplierHistory, // Expose multiplierHistory
    MAX_TRAIL_POINTS, // Expose MAX_TRAIL_POINTS
    isShaking, // Expose shake state
    // Actions
    setBetAmount,
    startGame,
    cashOut,
    resetGame,
  };
};