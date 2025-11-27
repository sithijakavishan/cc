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

export const useCrashGame = () => {
  const { user, updateBalance, globalSettings } = useAuth();
  const [betAmount, setBetAmount] = useState<number>(10);
  const [gameState, setGameState] = useState<GameState>("betting");
  const [currentMultiplier, setCurrentMultiplier] = useState<number>(1.0);
  const [crashPoint, setCrashPoint] = useState<number>(0);
  const [cashedOutMultiplier, setCashedOutMultiplier] = useState<number | null>(null);
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [message, setMessage] = useState<string>("Place your bet and click Start!");
  const [autoCashOutMultiplier, setAutoCashOutMultiplier] = useState<number>(0); // New state for auto cash out, 0 means inactive

  // For GameOutcomeDisplay
  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0);
  const [lastGameMessage, setLastGameMessage] = useState<string>("");
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false);

  // Line trail states
  const [multiplierHistory, setMultiplierHistory] = useState<number[]>([]);
  const lastTrailPointTime = useRef<DOMHighResTimeStamp | null>(null);

  const animationFrameId = useRef<number | null>(null);
  const startTime = useRef<DOMHighResTimeStamp | null>(null); // Corrected typo here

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
    // setAutoCashOutMultiplier(0); // Keep auto cash out value for next round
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
    const RTP = 0.99; // Return to Player percentage for the game's inherent probability
    const MIN_CRASH_POINT = 1.01;
    const INSTANT_CRASH_PROBABILITY = 0.08; // 8% chance to crash at 1.01x

    let randomValue = Math.random(); // Uniform random number [0, 1)

    if (randomValue < INSTANT_CRASH_PROBABILITY) {
      // 8% of the time, force crash at 1.01x
      return MIN_CRASH_POINT;
    } else {
      const scaledRandomValue = (randomValue - INSTANT_CRASH_PROBABILITY) / (1 - INSTANT_CRASH_PROBABILITY);
      let crashPoint = RTP / (1 - scaledRandomValue);
      return parseFloat(Math.max(MIN_CRASH_POINT, crashPoint).toFixed(2));
    }
  }, []);

  const endGame = useCallback((outcome: "cashed_out" | "crashed", finalMultiplier: number, bet: number, crashAt: number, messageText: string) => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }
    console.log("endGame called. Outcome:", outcome, "Final Multiplier:", finalMultiplier.toFixed(2));

    let netChange = 0; // This will be the total amount returned to the user's balance
    let profitOrLoss = 0; // This will be the net profit/loss for display

    if (outcome === "cashed_out") {
      const grossWinnings = bet * finalMultiplier;
      const houseEdgeFactor = 1 - (globalSettings.globalHouseEdge / 100);
      netChange = grossWinnings * houseEdgeFactor; // Apply house edge to the entire payout
      profitOrLoss = netChange - bet; // Calculate actual profit/loss

      updateBalance(netChange);
      toast.success(`Cashed out at ${finalMultiplier.toFixed(2)}x! Gained ${profitOrLoss.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $FUN.`);
    } else { // crashed
      netChange = -bet; // User loses their bet
      profitOrLoss = -bet;
      updateBalance(netChange);
      toast.error(`Crashed at ${crashAt.toFixed(2)}x! Lost ${bet.toLocaleString()} $FUN.`);
    }

    const newResult: GameResult = {
      betAmount: bet,
      cashOutMultiplier: outcome === "cashed_out" ? finalMultiplier : null,
      crashPoint: crashAt,
      outcome,
      payout: profitOrLoss, // Store net profit/loss here
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));

    setLastGameOutcome(outcome === "cashed_out" ? "cashed_out" : "lose");
    setLastGamePayout(profitOrLoss); // Pass profit/loss to outcome display
    setLastGameBetAmount(bet);
    setLastGameMessage(messageText);
    
    // Add a small delay before showing the outcome display
    setTimeout(() => {
      console.log("endGame: Setting showOutcomeDisplay(true) after delay.");
      setShowOutcomeDisplay(true);
    }, 100); // 100ms delay
  }, [updateBalance, globalSettings.globalHouseEdge]);

  const cashOut = useCallback((forcedMultiplier?: number) => {
    if (gameState !== "running") {
      console.log("cashOut: Not in 'running' state, returning.");
      return;
    }

    const finalMultiplier = forcedMultiplier || currentMultiplier;
    setCashedOutMultiplier(finalMultiplier);
    setGameState("cashed_out");
    console.log("cashOut called. GameState set to 'cashed_out'. Multiplier:", finalMultiplier.toFixed(2));
    endGame("cashed_out", finalMultiplier, betAmount, crashPoint, `Cashed out at ${finalMultiplier.toFixed(2)}x!`);
  }, [gameState, currentMultiplier, betAmount, crashPoint, endGame]);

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
    // Validate autoCashOutMultiplier here
    if (autoCashOutMultiplier > 0 && autoCashOutMultiplier < 1.01) { // Must be >= 1.01
      toast.error("Auto Cash Out multiplier must be 1.01x or greater.");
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

    const animateMultiplier = (timestamp: DOMHighResTimeStamp) => {
      if (!startTime.current) startTime.current = timestamp;
      const elapsed = timestamp - startTime.current; // in ms

      const growthRate = 0.1;
      const newMultiplier = Math.exp(growthRate * elapsed / 1000);

      // Auto Cash Out check
      if (autoCashOutMultiplier > 0 && newMultiplier >= autoCashOutMultiplier) { // Check if active and reached
        console.log("Auto cash out triggered at:", newMultiplier.toFixed(2));
        cashOut(autoCashOutMultiplier); // Trigger auto cash out
        return; // Stop animation frame requests
      }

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
  }, [user, betAmount, updateBalance, generateCrashPoint, endGame, autoCashOutMultiplier, cashOut]);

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
    multiplierHistory,
    autoCashOutMultiplier, // Expose autoCashOutMultiplier
    MAX_TRAIL_POINTS,
    // Actions
    setBetAmount,
    startGame,
    cashOut,
    resetGame,
    setAutoCashOutMultiplier, // Expose setAutoCashOutMultiplier
  };
};