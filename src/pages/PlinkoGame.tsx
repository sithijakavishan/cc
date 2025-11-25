"use client";

import React, { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { History, Play, DollarSign } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay"; // Import the new component

interface GameResult {
  betAmount: number;
  multiplier: number;
  winnings: number;
  timestamp: string;
}

const multipliers = [0.5, 1, 0.5, 2, 0.5, 1, 0.5, 3, 0.5, 1, 0.5, 5, 0.5, 1, 0.5, 10, 0.5, 1, 0.5, 5, 0.5, 1, 0.5, 3, 0.5, 1, 0.5, 2, 0.5, 1, 0.5]; // Example multipliers for 16 slots

const PlinkoGame = () => {
  const { user, updateBalance } = useAuth();
  const [betAmount, setBetAmount] = useState<number>(10);
  const [gameState, setGameState] = useState<"betting" | "dropping" | "gameOver">("betting");
  const [lastMultiplier, setLastMultiplier] = useState<number | null>(null);
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [chipPosition, setChipPosition] = useState<number>(0); // 0 to multipliers.length - 1
  const [message, setMessage] = useState<string>("Place your bet and drop the chip!");

  // State for GameOutcomeDisplay
  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0);
  const [lastGameMessage, setLastGameMessage] = useState<string>("");
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false); // New state for outcome display

  const initializeGame = useCallback(() => {
    setGameState("betting");
    setLastMultiplier(null);
    setMessage("Place your bet and drop the chip!");
    setLastGameOutcome(null); // Reset outcome display
    setLastGameMessage("");
    setShowOutcomeDisplay(false); // Reset outcome display visibility
  }, []);

  const dropChip = useCallback(() => {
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
    setGameState("dropping");
    setMessage("Chip is dropping...");
    setLastMultiplier(null);
    setLastGameOutcome(null); // Reset outcome display for new game
    setLastGameMessage("");
    setShowOutcomeDisplay(false); // Ensure outcome display is hidden

    let currentPos = Math.floor(multipliers.length / 2); // Start in the middle
    setChipPosition(currentPos);

    let row = 0;
    const totalRows = 10; // Simulate 10 rows of pegs

    const interval = setInterval(() => {
      if (row >= totalRows) {
        clearInterval(interval);
        const finalMultiplier = multipliers[currentPos];
        const winnings = betAmount * finalMultiplier;
        updateBalance(winnings);
        setLastMultiplier(finalMultiplier);
        setGameState("gameOver");
        const messageText = `Landed on ${finalMultiplier}x! You won ${winnings.toLocaleString()} $FUN.`;
        setMessage(messageText);
        toast.success(`You won ${winnings.toLocaleString()} $FUN!`);
        addGameResult(finalMultiplier, winnings);

        // Set states for GameOutcomeDisplay
        setLastGameOutcome("win"); // Plinko is always a win or lose based on multiplier
        setLastGamePayout(winnings - betAmount);
        setLastGameBetAmount(betAmount);
        setLastGameMessage(messageText);

        // Show outcome display after a delay
        setTimeout(() => {
          setShowOutcomeDisplay(true);
        }, 1000); // 1 second delay
        return;
      }

      // Simulate bouncing left or right
      currentPos += Math.random() < 0.5 ? -1 : 1;
      currentPos = Math.max(0, Math.min(multipliers.length - 1, currentPos)); // Keep within bounds
      setChipPosition(currentPos);
      row++;
    }, 150); // Adjust speed of chip drop animation

  }, [betAmount, user, updateBalance]);

  const addGameResult = (multiplier: number, winnings: number) => {
    const newResult: GameResult = {
      betAmount,
      multiplier,
      winnings: winnings - betAmount, // Store net winnings
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10)); // Keep last 10 results
  };

  return (
    <div className="min-h-[calc(100vh-160px)] flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-4xl">
        <CardHeader className="text-center">
          <CardTitle className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
            Plinko
          </CardTitle>
          <CardDescription className="text-lg text-muted-foreground">
            Drop the chip and watch it bounce to a multiplier!
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Game Controls */}
          <div className="lg:col-span-1 space-y-6">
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
                disabled={gameState === "dropping" || gameState === "gameOver"}
              />
            </div>

            {gameState === "betting" && (
              <Button onClick={dropChip} className="w-full text-lg py-6" disabled={!user}>
                <Play className="mr-2 h-5 w-5" /> Drop Chip
              </Button>
            )}
            {gameState === "dropping" && (
              <Button className="w-full text-lg py-6" disabled>
                <DollarSign className="mr-2 h-5 w-5" /> Dropping...
              </Button>
            )}
            {!user && <p className="text-center text-sm text-red-500">Login to play</p>}

            <Separator />

            <div className="space-y-2">
              <h3 className="text-xl font-semibold flex items-center gap-2">
                <History className="h-5 w-5" /> Recent Games
              </h3>
              <ScrollArea className="h-48 w-full rounded-md border p-4">
                {gameResults.length === 0 ? (
                  <p className="text-center text-muted-foreground">No recent games.</p>
                ) : (
                  <div className="space-y-2">
                    {gameResults.map((result, index) => (
                      <div
                        key={index}
                        className={`flex justify-between items-center text-sm ${
                          result.winnings >= 0 ? "text-green-500" : "text-red-500"
                        }`}
                      >
                        <span>
                          {result.timestamp} - Bet: {result.betAmount.toLocaleString()} $FUN, Multiplier: {result.multiplier}x
                        </span>
                        <span className="font-bold">
                          {result.winnings >= 0 ? `+${result.winnings.toLocaleString()}` : result.winnings.toLocaleString()} $FUN
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>
          </div>

          {/* Plinko Board */}
          <div className="lg:col-span-2 flex flex-col items-center justify-center p-4 bg-gray-800 rounded-lg shadow-inner relative overflow-hidden">
            <div className="absolute top-4 text-center text-xl font-semibold text-primary-foreground">
              {message}
            </div>
            <div className="relative w-full max-w-md aspect-square flex flex-col justify-between items-center p-4">
              {/* Pegs (simplified visual representation) */}
              {Array.from({ length: 10 }).map((_, rowIndex) => (
                <div key={rowIndex} className="flex justify-center gap-4 my-2">
                  {Array.from({ length: 8 + rowIndex }).map((_, pegIndex) => (
                    <div key={pegIndex} className="w-2 h-2 bg-gray-500 rounded-full"></div>
                  ))}
                </div>
              ))}

              {/* Chip */}
              {gameState === "dropping" && (
                <div
                  className="absolute top-16 w-6 h-6 bg-yellow-400 rounded-full shadow-lg transition-all duration-150 ease-linear"
                  style={{
                    left: `calc(${(chipPosition / (multipliers.length - 1)) * 100}% - 12px)`,
                    transform: `translateY(${Math.min(10, Math.floor(chipPosition / 2))} * 20px)` // Simple vertical animation
                  }}
                ></div>
              )}

              {/* Multiplier Slots */}
              <div className="absolute bottom-0 left-0 right-0 flex justify-between bg-gray-900 p-2 rounded-b-lg">
                {multipliers.map((mult, index) => (
                  <div
                    key={index}
                    className={cn(
                      "flex-1 text-center text-xs font-bold py-1 rounded-sm",
                      index === chipPosition && gameState === "gameOver" && "bg-green-600 text-white",
                      index === chipPosition && gameState === "dropping" && "bg-yellow-500 text-white",
                      "text-gray-300"
                    )}
                  >
                    {mult}x
                  </div>
                ))}
              </div>
            </div>
            {lastMultiplier !== null && gameState === "gameOver" && (
              <div className="mt-4 text-center">
                <p className="text-2xl font-bold text-green-500">
                  You landed on {lastMultiplier}x!
                </p>
                <p className="text-xl font-semibold text-yellow-400">
                  Total Winnings: {(betAmount * lastMultiplier).toLocaleString()} $FUN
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

export default PlinkoGame;