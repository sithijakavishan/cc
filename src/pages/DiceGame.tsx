"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { History, ChevronUp, ChevronDown, RefreshCw } from "lucide-react"; // Removed ArrowRight, ArrowLeft
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay";

interface GameResult {
  betAmount: number;
  target: number;
  rollType: "over" | "under";
  diceRoll: number;
  outcome: "win" | "lose";
  payout: number;
  timestamp: string;
}

const DiceGame = () => {
  const { user, updateBalance, globalSettings } = useAuth();
  const [betAmount, setBetAmount] = useState<number>(10);
  const [targetNumber, setTargetNumber] = useState<number[]>([50]); // Slider for integer target 1-99
  const [rollType, setRollType] = useState<"over" | "under">("over");
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [gameState, setGameState] = useState<"betting" | "rolling" | "gameOver">("betting");

  // State for GameOutcomeDisplay
  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0);
  const [lastGameMessage, setLastGameMessage] = useState<string>("");
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false);

  const rollIndicatorRef = useRef<HTMLDivElement>(null);
  const animationFrameId = useRef<number | null>(null);

  const initializeGame = useCallback(() => {
    setGameState("betting");
    setLastRoll(null);
    setLastGameOutcome(null);
    setLastGameMessage("");
    setShowOutcomeDisplay(false);
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
      animationFrameId.current = null;
    }
    // Reset indicator position if it was stuck
    if (rollIndicatorRef.current) {
      rollIndicatorRef.current.style.left = `0%`;
      rollIndicatorRef.current.style.transform = `translateX(-50%)`;
    }
  }, []);

  useEffect(() => {
    initializeGame();
  }, [initializeGame]);

  // Calculate Win Chance as a percentage (e.g., 49.5 for 49.5%)
  const calculateWinChancePercentage = useCallback(() => {
    const target = targetNumber[0]; // e.g., 50
    if (rollType === "under") {
      // Win if roll is < target. E.g., < 50 means 0.00 to 49.99. This is 50 "units" out of 100.
      return target;
    } else { // rollType === "over"
      // Win if roll is > target. E.g., > 50 means 50.01 to 99.99. This is 100 - 50 = 50 "units" out of 100.
      // If target is 0, roll over 0 means 0.01 to 99.99 (99.99 units).
      // If target is 99, roll over 99 means 99.01 to 99.99 (0.99 units).
      return 100 - target;
    }
  }, [targetNumber, rollType]);

  // Calculate Payout Multiplier using the provided formula
  const calculatePayoutMultiplier = useCallback(() => {
    const winChance = calculateWinChancePercentage(); // This is a percentage, e.g., 50
    if (winChance <= 0.01 || winChance > 99.99) return 0; // Handle boundary cases to prevent division by zero or extremely high payouts

    const houseEdgeFactor = (1 - (globalSettings.globalHouseEdge / 100)); // e.g., 0.99 for 1% house edge
    return (houseEdgeFactor / (winChance / 100)); // User's formula: (1 - House Edge) / (Win Chance / 100)
  }, [calculateWinChancePercentage, globalSettings.globalHouseEdge]);

  const handleBetAmountChange = (value: number) => {
    if (gameState === "betting") {
      setBetAmount(Math.max(1, parseFloat(value.toFixed(2))));
    }
  };

  const handleBetAmountModifier = (modifier: "half" | "double" | "up" | "down") => {
    if (gameState !== "betting") return;
    setBetAmount(prev => {
      let newAmount = prev;
      if (modifier === "half") newAmount = Math.max(1, Math.floor(prev / 2));
      if (modifier === "double") newAmount = prev * 2;
      if (modifier === "up") newAmount = prev + 1;
      if (modifier === "down") newAmount = Math.max(1, prev - 1);
      return newAmount;
    });
  };

  const handlePlay = () => {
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

    setGameState("rolling");
    updateBalance(-betAmount); // Deduct bet immediately

    const target = targetNumber[0];
    // Generate a random number between 0.00 and 99.99, to 2 decimal places
    const diceRoll = parseFloat((Math.random() * 99.99).toFixed(2));

    let outcome: "win" | "lose" = "lose";
    let payout = 0;
    let messageText = "";

    if (rollType === "over" && diceRoll > target) {
      outcome = "win";
      const multiplier = calculatePayoutMultiplier();
      payout = betAmount * multiplier;
      updateBalance(payout); // Add total payout (original bet + profit)
      messageText = `You rolled ${diceRoll.toFixed(2)} and WON ${payout.toLocaleString()} $FUN!`;
      toast.success(messageText);
    } else if (rollType === "under" && diceRoll < target) {
      outcome = "win";
      const multiplier = calculatePayoutMultiplier();
      payout = betAmount * multiplier;
      updateBalance(payout); // Add total payout (original bet + profit)
      messageText = `You rolled ${diceRoll.toFixed(2)} and WON ${payout.toLocaleString()} $FUN!`;
      toast.success(messageText);
    } else {
      // Balance already deducted, no need to update again for loss
      messageText = `You rolled ${diceRoll.toFixed(2)} and LOST ${betAmount.toLocaleString()} $FUN.`;
      toast.error(messageText);
    }

    const newResult: GameResult = {
      betAmount,
      target,
      rollType,
      diceRoll,
      outcome,
      payout: outcome === "win" ? payout - betAmount : -betAmount, // Net payout
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));

    // Animate the roll
    const animateRoll = (startTime: DOMHighResTimeStamp) => {
      const duration = 1500; // 1.5 seconds for animation
      const elapsed = performance.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);

      if (rollIndicatorRef.current) {
        // Simulate a random "bouncing" effect during the roll
        const randomValue = parseFloat((Math.random() * 99.99).toFixed(2));
        const currentAnimatedValue = progress < 1 ? randomValue : diceRoll;
        const indicatorPosition = (currentAnimatedValue / 99.99) * 100; // Percentage for CSS left

        rollIndicatorRef.current.style.left = `${indicatorPosition}%`;
        rollIndicatorRef.current.style.transform = `translateX(-50%)`; // Corrected: always center the indicator
      }

      if (progress < 1) {
        animationFrameId.current = requestAnimationFrame(animateRoll);
      } else {
        setLastRoll(diceRoll);
        setGameState("gameOver");
        setLastGameOutcome(outcome);
        setLastGamePayout(newResult.payout);
        setLastGameBetAmount(betAmount);
        setLastGameMessage(messageText);
        if (animationFrameId.current) { // Explicitly cancel the animation frame
          cancelAnimationFrame(animationFrameId.current);
          animationFrameId.current = null;
        }
        setTimeout(() => {
          setShowOutcomeDisplay(true);
        }, 1000); // Show outcome display after 1 second
      }
    };

    animationFrameId.current = requestAnimationFrame(animateRoll);
  };

  const winChancePercentage = calculateWinChancePercentage().toFixed(2);
  const payoutMultiplier = calculatePayoutMultiplier().toFixed(2);

  return (
    <div className="min-h-[calc(100vh-160px)] flex flex-col items-center justify-center p-4 bg-gray-900 text-white">
      <Card className="w-full max-w-6xl bg-gray-800 border-gray-700 shadow-2xl">
        <CardHeader className="text-center bg-gray-700 rounded-t-lg p-4">
          <CardTitle className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-600">
            Dice Roll
          </CardTitle>
          <CardDescription className="text-lg text-muted-foreground">
            Bet on whether a random number between 0.00 and 99.99 will fall above or below your target.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
          {/* Left Column: Controls and History */}
          <div className="lg:col-span-1 space-y-6 bg-gray-900 p-4 rounded-lg border border-gray-700">
            <div className="flex justify-center gap-2 mb-4">
              <Button variant="secondary" className="flex-1" disabled>Manual</Button>
            </div>

            {/* Bet Amount */}
            <div className="space-y-2">
              <Label htmlFor="bet-amount" className="text-gray-300">Bet Amount</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="bet-amount"
                  type="number"
                  value={betAmount.toFixed(2)}
                  onChange={(e) => handleBetAmountChange(parseFloat(e.target.value) || 0)}
                  min="1"
                  step="0.01"
                  className="text-lg text-center bg-gray-700 border-gray-600 text-white flex-grow"
                  disabled={gameState !== "betting"}
                />
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountModifier("half")} disabled={gameState !== "betting"}>1/2</Button>
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountModifier("double")} disabled={gameState !== "betting"}>2x</Button>
                <div className="flex flex-col">
                  <Button variant="outline" size="xs" className="bg-gray-600 hover:bg-gray-500 text-white h-6" onClick={() => handleBetAmountModifier("up")} disabled={gameState !== "betting"}>
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="xs" className="bg-gray-600 hover:bg-gray-500 text-white h-6" onClick={() => handleBetAmountModifier("down")} disabled={gameState !== "betting"}>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Roll Type Toggle */}
            <div className="space-y-2">
              <Label className="text-gray-300">Roll Type</Label>
              <div className="flex gap-2">
                <Button
                  variant={rollType === "under" ? "default" : "outline"}
                  className={cn("flex-1", rollType === "under" ? "bg-blue-600 hover:bg-blue-700" : "bg-gray-600 hover:bg-gray-500 text-white")}
                  onClick={() => setRollType("under")}
                  disabled={gameState !== "betting"}
                >
                  Roll Under
                </Button>
                <Button
                  variant={rollType === "over" ? "default" : "outline"}
                  className={cn("flex-1", rollType === "over" ? "bg-blue-600 hover:bg-blue-700" : "bg-gray-600 hover:bg-gray-500 text-white")}
                  onClick={() => setRollType("over")}
                  disabled={gameState !== "betting"}
                >
                  Roll Over
                </Button>
              </div>
            </div>

            {/* Target Number Slider */}
            <div className="space-y-2">
              <Label className="text-gray-300">Target Number ({targetNumber[0]})</Label>
              <Slider
                min={1}
                max={99}
                step={1}
                value={targetNumber}
                onValueChange={setTargetNumber}
                className="w-full"
                disabled={gameState !== "betting"}
              />
            </div>

            {/* Multiplier, Roll Over/Under, Win Chance */}
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
              <div className="bg-gray-700 p-2 rounded-md">
                <p className="text-muted-foreground">Multiplier</p>
                <p className="font-bold text-lg text-green-400">{payoutMultiplier}x</p>
              </div>
              <div className="bg-gray-700 p-2 rounded-md">
                <p className="text-muted-foreground">{rollType === "over" ? "Roll Over" : "Roll Under"}</p>
                <p className="font-bold text-lg text-blue-400">{targetNumber[0]}</p>
              </div>
              <div className="bg-gray-700 p-2 rounded-md">
                <p className="text-muted-foreground">Win Chance</p>
                <p className="font-bold text-lg text-purple-400">{winChancePercentage}%</p>
              </div>
            </div>

            <Button onClick={handlePlay} className="w-full text-lg py-6 bg-green-600 hover:bg-green-700 text-white" disabled={!user || gameState !== "betting"}>
              Roll Dice!
            </Button>
            {!user && <p className="text-center text-sm text-red-500">Login to play</p>}

            <Separator className="bg-gray-600" />

            {/* Recent Games History */}
            <div className="space-y-2">
              <h3 className="text-xl font-semibold flex items-center gap-2 text-gray-200">
                <History className="h-5 w-5" /> Recent Rolls
              </h3>
              <ScrollArea className="h-48 w-full rounded-md border border-gray-700 p-4 bg-gray-900">
                {gameResults.length === 0 ? (
                  <p className="text-center text-muted-foreground">No recent rolls.</p>
                ) : (
                  <div className="space-y-2">
                    {gameResults.map((result, index) => (
                      <div
                        key={index}
                        className={`flex justify-between items-center text-sm ${
                          result.outcome === "win" ? "text-green-500" : "text-red-500"
                        }`}
                      >
                        <span>
                          {result.timestamp} - Rolled <span className="font-bold">{result.diceRoll.toFixed(2)}</span>{" "}
                          ({result.rollType === "over" ? ">" : "<"} {result.target})
                        </span>
                        <span className="font-bold">
                          {result.outcome === "win" ? `+${result.payout.toLocaleString()}` : `-${result.betAmount.toLocaleString()}`} $FUN
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>
          </div>

          {/* Right Column: Dice Roll Visualization */}
          <div className="lg:col-span-2 flex flex-col items-center justify-center p-4 bg-gray-900 rounded-lg shadow-inner relative">
            <div className="w-full max-w-xl h-24 flex items-center justify-center relative">
              {/* Background track */}
              <div className="absolute w-full h-4 rounded-full bg-gray-700 overflow-hidden">
                {/* Red/Green fill based on rollType and target */}
                <div
                  className={cn(
                    "absolute h-full",
                    rollType === "over" ? "bg-red-500" : "bg-green-500"
                  )}
                  style={{ width: `${targetNumber[0]}%` }}
                ></div>
                <div
                  className={cn(
                    "absolute h-full right-0",
                    rollType === "over" ? "bg-green-500" : "bg-red-500"
                  )}
                  style={{ width: `${100 - targetNumber[0]}%` }}
                ></div>
              </div>

              {/* Target indicator (blue thumb) */}
              <div
                className="absolute w-6 h-6 bg-blue-500 rounded-full shadow-lg flex items-center justify-center text-xs font-bold text-white"
                style={{ left: `${targetNumber[0]}%`, transform: 'translateX(-50%)' }}
              >
                {targetNumber[0]}
              </div>

              {/* Roll indicator (animated dot) */}
              {gameState === "rolling" && (
                <div
                  ref={rollIndicatorRef}
                  className="absolute w-4 h-4 bg-white rounded-full shadow-xl transition-all duration-100 ease-linear"
                  style={{ left: `0%`, transform: 'translateX(-50%)' }}
                ></div>
              )}
            </div>

            {lastRoll !== null && (
              <div className="mt-8 text-center">
                <p className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-600">
                  {lastRoll.toFixed(2)}
                </p>
                <p className="text-xl text-muted-foreground mt-2">
                  You rolled {lastRoll.toFixed(2)}!
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {showOutcomeDisplay && lastGameOutcome && (
        <GameOutcomeDisplay
          outcome={lastGameOutcome}
          betAmount={lastGameBetAmount}
          payout={lastGamePayout}
          message={lastGameMessage}
          onPlayAgain={initializeGame}
        />
      )}
    </div>
  );
};

export default DiceGame;