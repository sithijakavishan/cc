"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { History, Play, DollarSign, RefreshCw, Rocket } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay";
import { useCrashGame } from "@/hooks/useCrashGame";
import { useAuth } from "@/context/AuthContext";
import SmokeTrail from "@/components/SmokeTrail"; // Import the new SmokeTrail component

const CrashGame = () => {
  const { user } = useAuth();
  const {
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
    setBetAmount,
    startGame,
    cashOut,
    resetGame,
  } = useCrashGame();

  const handleBetAmountChange = (value: number) => {
    if (gameState === "betting") {
      setBetAmount(Math.max(1, parseFloat(value.toFixed(2))));
    }
  };

  const getMultiplierColor = (multiplier: number) => {
    if (multiplier < 1.5) return "text-yellow-400";
    if (multiplier < 3) return "text-orange-400";
    if (multiplier < 10) return "text-red-400";
    return "text-purple-400";
  };

  // Calculate rocket's dynamic Y position for the smoke trail
  // The rocket's base position is top-1/3 (approx 33.33%)
  // It moves up by (currentMultiplier - 1) * 10px
  const rocketBaseY = 33.33; // Percentage from top
  const rocketDynamicYOffset = (currentMultiplier - 1) * 10; // Pixels moved up
  const rocketCalculatedY = rocketBaseY - rocketDynamicYOffset; // This is a percentage, but the SmokeTrail expects pixels for Y.
  // Let's simplify for now and pass the raw offset, and let SmokeTrail handle the base positioning.
  // The rocket is centered horizontally with left-1/2 and -translate-x-1/2.
  // So, rocketX is effectively 50%.
  const rocketXPosition = "50"; // As a string to match SmokeTrail's expectation
  const rocketYPosition = `${rocketCalculatedY}`; // This will be a percentage, but SmokeTrail expects pixels.
  // Let's adjust SmokeTrail to take percentage for Y as well, or calculate pixel value here.
  // For simplicity, let's pass the pixel offset and let SmokeTrail add it to a base.
  // The rocket's style transform is `translate(-50%, -50%) translateY(-${rocketDynamicYOffset}px) rotate(-45deg)`
  // The `top-1/3` means its *initial* top is 33.33%.
  // So, the actual Y position of the rocket's center is `(parentHeight * 0.3333) - rocketDynamicYOffset`.
  // We need to pass this absolute pixel value to SmokeTrail.
  // Since we don't have parentHeight here, let's make SmokeTrail relative to the rocket's base position.

  // Re-evaluating: The SmokeTrail component needs to know the *absolute* pixel position of the rocket.
  // The rocket is positioned with `top-1/3 left-1/2 -translate-x-1/2`.
  // Its `transform` then adds `translateY(-${(currentMultiplier - 1) * 10}px)`.
  // Let's assume the parent `div` for the game display has a known height or aspect ratio.
  // For now, I'll pass the `currentMultiplier` and let `SmokeTrail` derive its own `y` based on a fixed base.
  // This is a bit of a hack, but avoids needing `useRef` for parent dimensions here.

  // Let's adjust SmokeTrail to take `currentMultiplier` directly and calculate its own Y.
  // This means updating SmokeTrail.tsx again. I'll do that after this file.
  // For now, I'll pass the rocket's X and Y as strings that SmokeTrail can parse.

  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center p-4 bg-gray-900 text-white">
      <Card className="w-full max-w-4xl bg-gray-800 border-gray-700 shadow-2xl">
        <CardHeader className="text-center bg-gray-700 rounded-t-lg p-4">
          <CardTitle className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-600">
            Crash
          </CardTitle>
          <CardDescription className="text-lg text-muted-foreground">
            {message}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 p-6 h-full">
          {/* Left Column: Controls and History */}
          <div className="space-y-6">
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
                  className="text-lg text-center bg-gray-900 border-gray-600 text-white flex-grow"
                  disabled={gameState !== "betting"}
                />
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountChange(Math.max(1, Math.floor(betAmount / 2)))} disabled={gameState !== "betting"}>1/2</Button>
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountChange(betAmount * 2)} disabled={gameState !== "betting"}>2x</Button>
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => user && handleBetAmountChange(user.balance)} disabled={gameState !== "betting" || !user}>Max</Button>
              </div>
            </div>

            {/* Game Buttons */}
            {gameState === "betting" && (
              <Button onClick={startGame} className="w-full text-lg py-6 bg-blue-600 hover:bg-blue-700 text-white" disabled={!user}>
                <Play className="mr-2 h-5 w-5" /> Start Game
              </Button>
            )}
            {gameState === "running" && (
              <Button onClick={cashOut} className="w-full text-lg py-6 bg-green-600 hover:bg-green-700 text-white">
                <DollarSign className="mr-2 h-5 w-5" /> Cash Out ({currentMultiplier.toFixed(2)}x)
              </Button>
            )}
            {(gameState === "crashed" || gameState === "cashed_out") && (
              <Button onClick={resetGame} className="w-full text-lg py-6 bg-purple-600 hover:bg-purple-700 text-white">
                <RefreshCw className="mr-2 h-5 w-5" /> Play Again
              </Button>
            )}
            {!user && <p className="text-center text-sm text-red-500">Login to play</p>}

            <Separator className="bg-gray-600" />

            {/* Recent Games History */}
            <div className="space-y-2">
              <h3 className="text-xl font-semibold flex items-center gap-2 text-gray-200">
                <History className="h-5 w-5" /> Recent Games
              </h3>
              <ScrollArea className="h-48 w-full rounded-md border border-gray-700 p-4 bg-gray-900">
                {gameResults.length === 0 ? (
                  <p className="text-center text-muted-foreground">No recent games.</p>
                ) : (
                  <div className="space-y-2">
                    {gameResults.map((result, index) => (
                      <div
                        key={index}
                        className={`flex justify-between items-center text-sm ${
                          result.outcome === "cashed_out"
                            ? "text-green-500"
                            : "text-red-500"
                        }`}
                      >
                        <span>
                          {result.timestamp} - Bet: {result.betAmount.toLocaleString()} $FUN
                        </span>
                        <span className="font-bold">
                          {result.outcome === "cashed_out"
                            ? `Cashed Out @ ${result.cashOutMultiplier?.toFixed(2)}x (+${(result.payout - result.betAmount).toLocaleString()})`
                            : `Crashed @ ${result.crashPoint.toFixed(2)}x (-${result.betAmount.toLocaleString()})`} $FUN
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>
          </div>

          {/* Right Column: Game Display */}
          <div className="flex flex-col items-center justify-center p-4 bg-gray-900 rounded-lg shadow-inner relative overflow-hidden flex-grow">
            <div className="relative w-full aspect-square flex items-center justify-center">
              {/* Smoke Trail */}
              <SmokeTrail 
                rocketX={rocketXPosition} 
                rocketY={`${rocketCalculatedY}`} // Pass the calculated Y percentage
                isGameRunning={gameState === "running"} 
              />

              {/* Rocket Icon */}
              <Rocket
                className={cn(
                  "absolute h-24 w-24 text-blue-400 transition-transform duration-100 ease-linear top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2", // Centered initially
                  gameState === "running" && "animate-bounce-up",
                  gameState === "crashed" && "animate-shake"
                )}
                style={{
                  transform: `translate3d(-50%, calc(-50% - ${(currentMultiplier - 1) * 10}px), 0) rotate(-45deg)`, // Use translate3d for smoother animation
                  opacity: gameState === "crashed" ? 0.5 : 1,
                }}
              />

              {/* Multiplier Display */}
              <div className="absolute text-center bottom-1/4 left-1/2 -translate-x-1/2"> {/* Positioned lower */}
                <p className="text-6xl font-extrabold leading-none">
                  <span className={cn(
                    "transition-colors duration-200",
                    gameState === "running" && getMultiplierColor(currentMultiplier),
                    gameState === "crashed" && "text-red-500",
                    gameState === "cashed_out" && "text-green-500"
                  )}>
                    {currentMultiplier.toFixed(2)}
                  </span>
                  <span className="text-gray-400">x</span>
                </p>
                {gameState === "cashed_out" && cashedOutMultiplier && (
                  <p className="text-xl font-semibold text-green-400 mt-2">
                    Cashed out at {cashedOutMultiplier.toFixed(2)}x!
                  </p>
                )}
                {gameState === "crashed" && crashPoint > 0 && (
                  <p className="text-xl font-semibold text-red-400 mt-2">
                    Crashed at {crashPoint.toFixed(2)}x!
                  </p>
                )}
              </div>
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
          onPlayAgain={resetGame}
        />
      )}
    </div>
  );
};

export default CrashGame;