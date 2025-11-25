"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { History } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay"; // Import the new component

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
  const { user, updateBalance, globalSettings } = useAuth(); // Destructure globalSettings
  const [betAmount, setBetAmount] = useState<number>(10);
  const [targetNumber, setTargetNumber] = useState<number[]>([50]); // Slider value
  const [rollType, setRollType] = useState<"over" | "under">("over");
  const [lastRoll, setLastRoll] = useState<number | null>(null);
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [gameState, setGameState] = useState<"betting" | "gameOver">("betting"); // Added gameState

  // State for GameOutcomeDisplay
  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0);
  const [lastGameMessage, setLastGameMessage] = useState<string>("");
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false); // New state for outcome display

  const initializeGame = () => {
    setGameState("betting");
    setLastRoll(null);
    setLastGameOutcome(null); // Reset outcome display
    setLastGameMessage("");
    setShowOutcomeDisplay(false); // Reset outcome display visibility
  };

  const calculateWinChance = () => {
    const target = targetNumber[0];
    if (rollType === "over") {
      return (100 - target) / 100; // Probability of rolling > target
    } else {
      return (target - 1) / 100; // Probability of rolling < target
    }
  };

  const calculatePayoutMultiplier = () => {
    const winChance = calculateWinChance();
    if (winChance === 0) return 0;
    // Use globalHouseEdge from settings, convert percentage to decimal
    const houseEdge = globalSettings.globalHouseEdge / 100; 
    return (1 / winChance) * (1 - houseEdge);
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

    setGameState("betting"); // Ensure betting state before roll
    const target = targetNumber[0];
    const diceRoll = Math.floor(Math.random() * 100) + 1; // Roll between 1 and 100
    setLastRoll(diceRoll);

    let outcome: "win" | "lose" = "lose";
    let payout = 0;
    let messageText = "";

    if (rollType === "over" && diceRoll > target) {
      outcome = "win";
      const multiplier = calculatePayoutMultiplier();
      payout = betAmount * multiplier;
      updateBalance(payout - betAmount); // Add profit (payout - original bet)
      messageText = `You rolled ${diceRoll} and WON ${payout.toLocaleString()} $FUN!`;
      toast.success(messageText);
    } else if (rollType === "under" && diceRoll < target) {
      outcome = "win";
      const multiplier = calculatePayoutMultiplier();
      payout = betAmount * multiplier;
      updateBalance(payout - betAmount); // Add profit (payout - original bet)
      messageText = `You rolled ${diceRoll} and WON ${payout.toLocaleString()} $FUN!`;
      toast.success(messageText);
    } else {
      updateBalance(-betAmount); // Deduct bet amount
      messageText = `You rolled ${diceRoll} and LOST ${betAmount.toLocaleString()} $FUN.`;
      toast.error(messageText);
    }

    const newResult: GameResult = {
      betAmount,
      target,
      rollType,
      diceRoll,
      outcome,
      payout: outcome === "win" ? payout : -betAmount,
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10)); // Keep last 10 results

    // Set states for GameOutcomeDisplay
    setLastGameOutcome(outcome);
    setLastGamePayout(outcome === "win" ? payout - betAmount : -betAmount); // Net payout
    setLastGameBetAmount(betAmount);
    setLastGameMessage(messageText);
    setGameState("gameOver");

    // Show outcome display after a delay
    setTimeout(() => {
      setShowOutcomeDisplay(true);
    }, 1000); // 1 second delay
  };

  const winChancePercentage = (calculateWinChance() * 100).toFixed(2);
  const payoutMultiplier = calculatePayoutMultiplier().toFixed(2);

  return (
    <div className="min-h-[calc(100vh-160px)] flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-3xl">
        <CardHeader className="text-center">
          <CardTitle className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-600">
            Dice Roll
          </CardTitle>
          <CardDescription className="text-lg text-muted-foreground">
            Bet on whether the dice roll will be over or under your target number.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Bet Controls */}
            <div className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="bet-amount">Bet Amount ($FUN)</Label>
                <Input
                  id="bet-amount"
                  type="number"
                  value={betAmount}
                  onChange={(e) => setBetAmount(parseFloat(e.target.value) || 0)}
                  min="1"
                  step="1"
                  className="text-lg"
                  disabled={gameState === "gameOver"}
                />
              </div>

              <div className="grid gap-2">
                <Label>Target Number ({targetNumber[0]})</Label>
                <Slider
                  min={1}
                  max={99}
                  step={1}
                  value={targetNumber}
                  onValueChange={setTargetNumber}
                  className="w-full"
                  disabled={gameState === "gameOver"}
                />
              </div>

              <div className="grid gap-2">
                <Label>Roll Type</Label>
                <div className="flex gap-2">
                  <Button
                    variant={rollType === "under" ? "default" : "outline"}
                    onClick={() => setRollType("under")}
                    className="flex-1"
                    disabled={gameState === "gameOver"}
                  >
                    Roll Under {targetNumber[0]}
                  </Button>
                  <Button
                    variant={rollType === "over" ? "default" : "outline"}
                    onClick={() => setRollType("over")}
                    className="flex-1"
                    disabled={gameState === "gameOver"}
                  >
                    Roll Over {targetNumber[0]}
                  </Button>
                </div>
              </div>

              <div className="flex justify-between items-center text-sm text-muted-foreground">
                <span>Win Chance: <span className="font-semibold text-primary">{winChancePercentage}%</span></span>
                <span>Payout: <span className="font-semibold text-primary">{payoutMultiplier}x</span></span>
              </div>

              <Button onClick={handlePlay} className="w-full text-lg py-6" disabled={!user || gameState === "gameOver"}>
                Roll Dice!
              </Button>
              {!user && <p className="text-center text-sm text-red-500">Login to play</p>}
            </div>

            {/* Game Output & History */}
            <div className="space-y-4">
              <div className="text-center">
                <h3 className="text-2xl font-semibold mb-2">Last Roll: {lastRoll !== null ? lastRoll : "-"}</h3>
                <p className="text-sm text-muted-foreground">
                  {lastRoll !== null && `Target: ${rollType === "over" ? ">" : "<"} ${targetNumber[0]}`}
                </p>
              </div>

              <Separator />

              <h3 className="text-xl font-semibold flex items-center gap-2">
                <History className="h-5 w-5" /> Recent Rolls
              </h3>
              <ScrollArea className="h-48 w-full rounded-md border p-4">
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
                          {result.timestamp} - Rolled <span className="font-bold">{result.diceRoll}</span>{" "}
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