"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { Bomb, Gem, Play, DollarSign, History, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay";
import { useMinesGame } from "@/hooks/useMinesGame"; // Import the new hook

const GRID_SIZE = 25; // 5x5 grid

const MinesGame = () => {
  const { user, globalSettings } = useAuth();
  const {
    betAmount,
    setBetAmount,
    numberOfMines,
    setNumberOfMines,
    grid,
    gameState,
    currentMultiplier,
    cellsClickedCount,
    gameResults,
    lastGameOutcome,
    lastGamePayout,
    lastGameBetAmount,
    lastGameMessage,
    showOutcomeDisplay,
    potentialWinnings,
    initializeGame,
    handleBetAmountChange,
    handleBetAmountModifier,
    handleStartGame,
    handleCellClick,
    handleCashOut,
    handlePickRandomTile,
    lastBetId, // Destructure lastBetId from the hook
  } = useMinesGame();

  return (
    <>
      <div className="flex flex-col items-center justify-center py-2 bg-gray-900 text-white">
        <Card className="w-full max-w-4xl bg-gray-800 border-gray-700 shadow-2xl">
          <CardHeader className="text-center bg-gray-700 rounded-t-lg p-4">
            <CardTitle className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-600">
              Mines
            </CardTitle>
            <CardDescription className="text-lg text-muted-foreground">
              Click cells to reveal multipliers and cash out before hitting a mine!
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col lg:flex-row gap-4 p-2 h-full">
            <div className="w-full lg:w-2/5 space-y-4 bg-gray-900 p-4 rounded-lg border border-gray-700">
              <div className="flex justify-center gap-2 mb-4">
                <Button variant="secondary" className="flex-1" disabled>Manual</Button>
              </div>

              <div className="space-y-2">
                <Label htmlFor="bet-amount" className="text-gray-300 text-base">Bet Amount ($USD)</Label>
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
                  <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => user && handleBetAmountModifier("max")} disabled={gameState !== "betting" || !user}>Max</Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-gray-300 text-base">Mines</Label>
                  <div className="flex items-center gap-2 bg-gray-700 p-2 rounded-md">
                    <Bomb className="h-5 w-5 text-red-500" />
                    <Input
                      type="number"
                      value={numberOfMines[0]}
                      onChange={(e) => setNumberOfMines([parseFloat(e.target.value) || 1])}
                      min="1"
                      max={GRID_SIZE - 1}
                      step="1"
                      className="text-lg text-center bg-transparent border-none text-white"
                      disabled={gameState !== "betting"}
                    />
                  </div>
                  <Slider
                    min={1}
                    max={GRID_SIZE - 1}
                    step={1}
                    value={numberOfMines}
                    onValueChange={(value) => { setNumberOfMines(value); }}
                    className="w-full"
                    disabled={gameState !== "betting"}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-gray-300 text-base">Gems</Label>
                  <div className="flex items-center gap-2 bg-gray-700 p-2 rounded-md">
                    <Gem className="h-5 w-5 text-green-500" />
                    <span className="text-lg font-bold text-white flex-grow text-center">
                      {GRID_SIZE - numberOfMines[0]}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-gray-300 text-base">Total profit ({currentMultiplier.toFixed(2)}x)</Label>
                <div className="flex items-center gap-2 bg-gray-700 p-2 rounded-md">
                  <DollarSign className="h-5 w-5 text-green-500" />
                  <span className="text-lg font-bold text-white flex-grow text-center">
                    {potentialWinnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $USD
                  </span>
                </div>
              </div>

              {gameState === "betting" && (
                <Button onClick={() => { handleStartGame(); }} className="w-full text-lg py-6 bg-green-600 hover:bg-green-700 text-white" disabled={!user}>
                  <Play className="mr-2 h-5 w-5" /> Start Game
                </Button>
              )}
              {gameState === "playing" && (
                <>
                  <Button onClick={() => { handlePickRandomTile(); }} className="w-full text-lg py-6 bg-gray-600 hover:bg-gray-500 text-white">
                    <Sparkles className="mr-2 h-5 w-5" /> Pick random tile
                  </Button>
                  <Button onClick={() => { handleCashOut(); }} className="w-full text-lg py-6 bg-green-500 hover:bg-green-600 text-white">
                    <DollarSign className="mr-2 h-5 w-5" /> Cashout ({potentialWinnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $USD)
                  </Button>
                </>
              )}
              {!user && <p className="text-center text-sm text-red-500">Login to play</p>}

              <Separator className="bg-gray-600" />

              <div className="space-y-2">
                  <h3 className="text-xl font-semibold flex items-center gap-2 text-gray-200">
                      <History className="h-5 w-5" /> Recent Games
                  </h3>
                  <ScrollArea className="h-32 w-full rounded-md border border-gray-700 p-4 bg-gray-900">
                      {gameResults.length === 0 ? (
                          <p className="text-center text-muted-foreground text-sm">No recent games.</p>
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
                                          {result.timestamp} - Bet: {result.betAmount.toLocaleString()} $USD, Mines: {result.mines}
                                      </span>
                                      <span className="font-bold">
                                          {result.winnings >= 0 ? `+${result.winnings.toLocaleString()}` : result.winnings.toLocaleString()} $USD
                                      </span>
                                  </div>
                              ))}
                          </div>
                      )}
                  </ScrollArea>
              </div>
            </div>

            <div className="flex-1 lg:w-3/5 flex flex-col items-center justify-center p-4 bg-gray-900 rounded-lg shadow-inner">
              <div className="relative w-full max-w-sm aspect-square flex flex-col items-center justify-center">
                <div className="grid grid-cols-5 gap-[2px] p-1 bg-gray-900 rounded-lg shadow-inner w-full h-full">
                  {grid.map((cell) => (
                    <Button
                      key={cell.id}
                      className={cn(
                        "relative flex items-center justify-center text-2xl font-bold transition-all duration-150 overflow-hidden aspect-square w-full h-full",
                        !cell.isRevealed && "bg-minesTile hover:bg-minesTile-hover",
                        cell.isRevealed && !cell.hasMine && "bg-gradient-to-br from-green-500 to-emerald-700 text-white animate-scale-in",
                        cell.isRevealed && cell.hasMine && cell.isClicked && "bg-gradient-to-br from-red-600 to-red-800 text-white animate-scale-in",
                        gameState === "gameOver" && cell.hasMine && !cell.isClicked && "bg-gradient-to-br from-red-900 to-red-950 text-white opacity-80 animate-scale-in",
                        gameState === "playing" && cell.isClicked && "cursor-not-allowed",
                        gameState === "playing" && !cell.isClicked && "cursor-pointer"
                      )}
                      onClick={() => handleCellClick(cell.id)}
                      disabled={gameState !== "playing" || cell.isClicked}
                    >
                      {cell.isRevealed ? (
                        cell.hasMine ? (
                          <Bomb className="h-1/2 w-1/2 text-red-300 drop-shadow-lg" />
                        ) : (
                          <Gem className="h-1/2 w-1/2 text-yellow-300 drop-shadow-lg" />
                        )
                      ) : (
                        <span className="text-gray-400"></span>
                      )}
                    </Button>
                  ))}
                </div>
              </div>
              {gameState === "playing" && (
                <div className="mt-4 text-center">
                  <p className="text-xl font-semibold text-muted-foreground">
                    Cells clicked: <span className="text-primary">{cellsClickedCount}</span>
                  </p>
                  <p className="text-2xl font-bold text-yellow-400">
                    Current Multiplier: {currentMultiplier.toFixed(2)}x
                  </p>
                  <p className="text-3xl font-extrabold text-green-500">
                    Potential Winnings: {potentialWinnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $USD
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {showOutcomeDisplay && lastGameOutcome && (
        <GameOutcomeDisplay
          outcome={lastGameOutcome}
          betAmount={lastGameBetAmount}
          payout={lastGamePayout}
          message={lastGameMessage}
          onPlayAgain={initializeGame}
          betId={lastBetId} {/* Pass lastBetId here */}
        />
      )}
    </>
  );
};

export default MinesGame;