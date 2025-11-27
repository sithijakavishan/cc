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
  const [crashPoint, setCrashPoint] = useState<number>(0); // This is the *target* crash point for the current round
  const [cashedOutMultiplier, setCashedOutMultiplier] = useState<number | null>(null);
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [message, setMessage] = useState<string>("Place your bet and click Start!");
  const [autoCashOutMultiplier, setAutoCashOutMultiplier] = useState<number>(0);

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
  const startTime = useRef<DOMHighResTimeStamp | null>(null);

  // Refs for latest state values to be used in animation loop
  const betAmountRef = useRef(betAmount);
  const crashPointRef = useRef(crashPoint);
  const autoCashOutMultiplierRef = useRef(autoCashOutMultiplier);
  const gameStateRef = useRef(gameState); // To check if game is still running

  useEffect(() => {
    betAmountRef.current = betAmount;
  }, [betAmount]);

  useEffect(() => {
    crashPointRef.current = crashPoint;
  }, [crashPoint]);

  useEffect(() => {
    autoCashOutMultiplierRef.current = autoCashOutMultiplier;
  }, [autoCashOutMultiplier]);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);


  const resetGame = useCallback(() => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }
    setGameState("betting");
    setCurrentMultiplier(1.0);
    setCrashPoint(0); // Reset crash point for next round
    setCashedOutMultiplier(null);
    setMessage("Place your bet and click Start!");
    startTime.current = null;
    setLastGameOutcome(null);
    setLastGamePayout(0);
    setLastGameBetAmount(0);
    setLastGameMessage("");
    setShowOutcomeDisplay(false);
    setMultiplierHistory([]);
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
    const RTP = 0.99;
    const MIN_CRASH_POINT = 1.01;
    const INSTANT_CRASH_PROBABILITY = 0.08;

    let randomValue = Math.random();

    if (randomValue < INSTANT_CRASH_PROBABILITY) {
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
      animationFrameId.current = null; // Clear the animation frame ID
    }
    
    let netChange = 0;
    let profitOrLoss = 0;

    if (outcome === "cashed_out") {
      const grossWinnings = bet * finalMultiplier;
      const houseEdgeFactor = 1 - (globalSettings.globalHouseEdge / 100);
      netChange = grossWinnings * houseEdgeFactor;
      profitOrLoss = netChange - bet;

      updateBalance(netChange);
      toast.success(`Cashed out at ${finalMultiplier.toFixed(2)}x! Gained ${profitOrLoss.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $USD.`);
    } else { // crashed
      netChange = -bet;
      profitOrLoss = -bet;
      updateBalance(netChange);
      toast.error(`Crashed at ${crashAt.toFixed(2)}x! Lost ${bet.toLocaleString()} $USD.`);
    }

    const newResult: GameResult = {
      betAmount: bet,
      cashOutMultiplier: outcome === "cashed_out" ? finalMultiplier : null,
      crashPoint: crashAt,
      outcome,
      payout: profitOrLoss,
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));

    setLastGameOutcome(outcome === "cashed_out" ? "cashed_out" : "lose");
    setLastGamePayout(profitOrLoss);
    setLastGameBetAmount(bet);
    setLastGameMessage(messageText);
    
    setTimeout(() => {
      setShowOutcomeDisplay(true);
    }, 100);
  }, [updateBalance, globalSettings.globalHouseEdge]);

  const cashOut = useCallback((forcedMultiplier?: number) => {
    // Use ref to get latest gameState
    if (gameStateRef.current !== "running") {
      return;
    }

    const finalMultiplier = forcedMultiplier || currentMultiplier;
    setCashedOutMultiplier(finalMultiplier);
    setGameState("cashed_out"); // Update state immediately
    endGame("cashed_out", finalMultiplier, betAmountRef.current, crashPointRef.current, `Cashed out at ${finalMultiplier.toFixed(2)}x!`);
  }, [currentMultiplier, endGame]); // betAmount and crashPoint are accessed via refs in endGame

  // The animation loop function
  const animateMultiplier = useCallback((timestamp: DOMHighResTimeStamp) => {
    // Use refs for latest state values
    const currentBetAmount = betAmountRef.current;
    const currentCrashPoint = crashPointRef.current;
    const currentAutoCashOutMultiplier = autoCashOutMultiplierRef.current;
    const currentGameState = gameStateRef.current;

    if (currentGameState !== "running") {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
        animationFrameId.current = null;
      }
      return;
    }

    if (!startTime.current) startTime.current = timestamp;
    const elapsed = timestamp - startTime.current;

    const growthRate = 0.1;
    const newMultiplier = Math.exp(growthRate * elapsed / 1000);

    // Auto Cash Out check
    if (currentAutoCashOutMultiplier > 0 && newMultiplier >= currentAutoCashOutMultiplier) {
      cashOut(currentAutoCashOutMultiplier);
      return;
    }

    if (newMultiplier >= currentCrashPoint) {
      setCurrentMultiplier(currentCrashPoint);
      setGameState("crashed"); // Update state immediately
      endGame("crashed", currentCrashPoint, currentBetAmount, currentCrashPoint, `Crashed at ${currentCrashPoint.toFixed(2)}x!`);
      return;
    }

    setCurrentMultiplier(parseFloat(newMultiplier.toFixed(2)));

    // Add trail point to history
    if (lastTrailPointTime.current === null || timestamp - lastTrailPointTime.current > TRAIL_INTERVAL_MS) {
      setMultiplierHistory(prev => {
        const updatedHistory = [...prev, newMultiplier];
        return updatedHistory.slice(-MAX_TRAIL_POINTS);
      });
      lastTrailPointTime.current = timestamp;
    }

    animationFrameId.current = requestAnimationFrame(animateMultiplier);
  }, [cashOut, endGame, setCurrentMultiplier, setGameState, setMultiplierHistory]); // Dependencies for animateMultiplier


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
    if (autoCashOutMultiplier > 0 && autoCashOutMultiplier < 1.01) {
      toast.error("Auto Cash Out multiplier must be 1.01x or greater.");
      return;
    }

    updateBalance(-betAmount);
    setLastGameBetAmount(betAmount);
    const newCrashPoint = generateCrashPoint();
    setCrashPoint(newCrashPoint); // Set the crash point for the current round
    setGameState("running");
    setCurrentMultiplier(1.0);
    setCashedOutMultiplier(null);
    setMessage("Game is running... Cash out before it crashes!");
    startTime.current = performance.now();
    setMultiplierHistory([1.0]);
    lastTrailPointTime.current = performance.now();

    animationFrameId.current = requestAnimationFrame(animateMultiplier);
  }, [user, betAmount, updateBalance, generateCrashPoint, autoCashOutMultiplier, animateMultiplier]);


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
    autoCashOutMultiplier,
    MAX_TRAIL_POINTS,
    // Actions
    setBetAmount,
    startGame,
    cashOut,
    resetGame,
    setAutoCashOutMultiplier,
  };
};