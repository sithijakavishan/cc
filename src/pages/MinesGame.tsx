"use client";

import React, { useState, useCallback, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { Bomb, Gem, Play, DollarSign, History } from "lucide-react";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay"; // Import the new component

interface Cell {
  id: number;
  hasMine: boolean;
  isRevealed: boolean;
  isClicked: boolean;
}

interface GameResult {
  betAmount: number;
  mines: number;
  cellsClicked: number;
  outcome: "cashed_out" | "hit_mine";
  winnings: number;
  timestamp: string;
}

const GRID_SIZE = 25; // 5x5 grid

const MinesGame = () => {
  const { user, updateBalance, globalSettings } = useAuth(); // Destructure globalSettings
  const [betAmount, setBetAmount] = useState<number>(10);
  const [numberOfMines, setNumberOfMines] = useState<number[]>([3]);
  const [grid, setGrid] = useState<Cell[]>([]);
  const [gameState, setGameState] = useState<"betting" | "playing" | "gameOver">("betting");
  const [currentMultiplier, setCurrentMultiplier] = useState<number>(1);
  const [cellsClickedCount, setCellsClickedCount] = useState<number>(0);
  const [gameResults, setGameResults] = useState<GameResult[]>([]);

  // State for GameOutcomeDisplay
  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0);
  const [lastGameMessage, setLastGameMessage] = useState<string>("");
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false); // New state for outcome display

  const initializeGame = useCallback(() => {
    generateGrid(numberOfMines[0]); // Regenerate grid for new game
    setGameState("betting");
    setCurrentMultiplier(1);
    setCellsClickedCount(0);
    setLastGameOutcome(null); // Reset outcome display
    setLastGameMessage("");
    setShowOutcomeDisplay(false); // Reset outcome display visibility
  }, [numberOfMines, generateGrid]);

  const generateGrid = useCallback((minesCount: number) => {
    const newGrid: Cell[] = Array.from({ length: GRID_SIZE }, (_, i) => ({
      id: i,
      hasMine: false,
      isRevealed: false,
      isClicked: false,
    }));

    let minesPlaced = 0;
    while (minesPlaced < minesCount) {
      const randomIndex = Math.floor(Math.random() * GRID_SIZE);
      if (!newGrid[randomIndex].hasMine) {
        newGrid[randomIndex].hasMine = true;
        minesPlaced++;
      }
    }
    setGrid(newGrid);
  }, []);

  const calculateNextMultiplier = useCallback(() => {
    // This is a simplified multiplier calculation.
    // In a real game, this would be more complex, often based on probability.
    // For simulation, we'll just increase it based on cells clicked and mines.
    const safeCells = GRID_SIZE - numberOfMines[0];
    if (cellsClickedCount === 0) return 1;
    
    // Simple progressive multiplier
    const baseMultiplier = 1 + (cellsClickedCount * 0.2); // 0.2x per safe click
    const mineFactor = 1 + (numberOfMines[0] * 0.1); // Higher mines = higher potential multiplier
    return baseMultiplier * mineFactor;
  }, [cellsClickedCount, numberOfMines]);

  useEffect(() => {
    if (gameState === "playing") {
      setCurrentMultiplier(calculateNextMultiplier());
    }
  }, [cellsClickedCount, gameState, calculateNextMultiplier]);

  const handleStartGame = () => {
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
    if (numberOfMines[0] < 1 || numberOfMines[0] >= GRID_SIZE) {
      toast.error(`Number of mines must be between 1 and ${GRID_SIZE - 1}.`);
      return;
    }

    updateBalance(-betAmount); // Deduct bet immediately
    generateGrid(numberOfMines[0]);
    setGameState("playing");
    setCurrentMultiplier(1);
    setCellsClickedCount(0);
    setLastGameOutcome(null); // Reset outcome display for new game
    setLastGameMessage("");
    setShowOutcomeDisplay(false); // Ensure outcome display is hidden
    toast.info(`Game started! Bet: ${betAmount} $FUN, Mines: ${numberOfMines[0]}`);
  };

  const handleCellClick = (id: number) => {
    if (gameState !== "playing") return;

    const newGrid = grid.map((cell) =>
      cell.id === id ? { ...cell, isClicked: true, isRevealed: true } : cell
    );
    setGrid(newGrid);

    const clickedCell = newGrid[id];

    if (clickedCell.hasMine) {
      // Hit a mine
      setGameState("gameOver");
      revealAllMines();
      const messageText = `BOOM! You hit a mine and lost ${betAmount.toLocaleString()} $FUN.`;
      toast.error(messageText);
      addGameResult("hit_mine", 0);
      setLastGameOutcome("lose"); // Treat hitting a mine as a loss
      setLastGamePayout(-betAmount);
      setLastGameBetAmount(betAmount);
      setLastGameMessage(messageText);
      setTimeout(() => {
        setShowOutcomeDisplay(true);
      }, 1500); // Delay for 1.5 seconds
    } else {
      // Safe click
      setCellsClickedCount((prev) => prev + 1);
      const newMultiplier = calculateNextMultiplier();
      setCurrentMultiplier(newMultiplier);
      toast.success(`Safe! Current potential winnings: ${(betAmount * newMultiplier).toLocaleString()} $FUN`);

      // Check if all safe cells are revealed
      const revealedSafeCells = newGrid.filter(cell => cell.isClicked && !cell.hasMine).length;
      if (revealedSafeCells === (GRID_SIZE - numberOfMines[0])) {
        // All safe cells revealed, auto cash out
        const houseEdgeFactor = 1 - (globalSettings.globalHouseEdge / 100);
        const winnings = betAmount * newMultiplier * houseEdgeFactor;
        updateBalance(winnings);
        setGameState("gameOver");
        revealAllMines();
        const messageText = `All safe cells revealed! Auto-cashed out ${winnings.toLocaleString()} $FUN.`;
        toast.success(messageText);
        addGameResult("cashed_out", winnings);
        setLastGameOutcome("cashed_out");
        setLastGamePayout(winnings - betAmount);
        setLastGameBetAmount(betAmount);
        setLastGameMessage(messageText);
        setTimeout(() => {
          setShowOutcomeDisplay(true);
        }, 1500); // Delay for 1.5 seconds
      }
    }
  };

  const handleCashOut = () => {
    if (gameState !== "playing" || cellsClickedCount === 0) {
      toast.error("You need to click at least one safe cell to cash out.");
      return;
    }
    const houseEdgeFactor = 1 - (globalSettings.globalHouseEdge / 100);
    const winnings = betAmount * currentMultiplier * houseEdgeFactor;
    updateBalance(winnings);
    setGameState("gameOver");
    revealAllMines();
    const messageText = `Cashed out! You won ${winnings.toLocaleString()} $FUN.`;
    toast.success(messageText);
    addGameResult("cashed_out", winnings);
    setLastGameOutcome("cashed_out");
    setLastGamePayout(winnings - betAmount);
    setLastGameBetAmount(betAmount);
    setLastGameMessage(messageText);
    setTimeout(() => {
      setShowOutcomeDisplay(true);
    }, 1500); // Delay for 1.5 seconds
  };

  const revealAllMines = () => {
    setGrid((prevGrid) =>
      prevGrid.map((cell) => (cell.hasMine ? { ...cell, isRevealed: true } : cell))
    );
  };

  const addGameResult = (outcome: "cashed_out" | "hit_mine", winnings: number) => {
    const newResult: GameResult = {
      betAmount,
      mines: numberOfMines[0],
      cellsClicked: cellsClickedCount,
      outcome,
      winnings,
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10)); // Keep last 10 results
  };

  const currentWinnings = betAmount * currentMultiplier;

  return (
    <div className="min-h-[calc(100vh-160px)] flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-4xl">
        <CardHeader className="text-center">
          <CardTitle className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-600">
            Mines
          </CardTitle>
          <CardDescription className="text-lg text-muted-foreground">
            Click cells to reveal multipliers and cash out before hitting a mine!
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
                disabled={gameState === "playing" || gameState === "gameOver"}
              />
            </div>

            <div className="grid gap-2">
              <Label>Number of Mines ({numberOfMines[0]})</Label>
              <Slider
                min={1}
                max={GRID_SIZE - 1}
                step={1}
                value={numberOfMines}
                onValueChange={setNumberOfMines}
                className="w-full"
                disabled={gameState === "playing" || gameState === "gameOver"}
              />
            </div>

            {gameState === "betting" && (
              <Button onClick={handleStartGame} className="w-full text-lg py-6" disabled={!user}>
                <Play className="mr-2 h-5 w-5" /> Start Game
              </Button>
            )}
            {gameState === "playing" && (
              <Button onClick={handleCashOut} className="w-full text-lg py-6 bg-green-600 hover:bg-green-700" disabled={cellsClickedCount === 0}>
                <DollarSign className="mr-2 h-5 w-5" /> Cash Out ({currentWinnings.toLocaleString()} $FUN)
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
                          result.outcome === "cashed_out" ? "text-green-500" : "text-red-500"
                        }`}
                      >
                        <span>
                          {result.timestamp} - Bet: {result.betAmount.toLocaleString()} $FUN, Mines: {result.mines}
                        </span>
                        <span className="font-bold">
                          {result.outcome === "cashed_out" ? `+${result.winnings.toLocaleString()}` : `-${result.betAmount.toLocaleString()}`} $FUN
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>
          </div>

          {/* Game Grid */}
          <div className="lg:col-span-2 flex flex-col items-center justify-center">
            <div className="grid grid-cols-5 gap-2 p-4 bg-gray-800 rounded-lg shadow-inner">
              {grid.map((cell) => (
                <Button
                  key={cell.id}
                  className={cn(
                    "w-16 h-16 md:w-20 md:h-20 lg:w-24 lg:h-24 flex items-center justify-center text-2xl font-bold rounded-md transition-all duration-100",
                    "bg-gray-700 hover:bg-gray-600 text-white",
                    cell.isClicked && !cell.hasMine && "bg-green-500 hover:bg-green-500 text-white",
                    cell.isClicked && cell.hasMine && "bg-red-500 hover:bg-red-500 text-white",
                    gameState === "gameOver" && cell.hasMine && !cell.isClicked && "bg-red-800 text-white opacity-70", // Show unclicked mines at game over
                    gameState === "playing" && cell.isClicked && "cursor-not-allowed",
                    gameState === "playing" && !cell.isClicked && "cursor-pointer"
                  )}
                  onClick={() => handleCellClick(cell.id)}
                  disabled={gameState !== "playing" || cell.isClicked}
                >
                  {cell.isRevealed ? (
                    cell.hasMine ? (
                      <Bomb className="h-8 w-8" />
                    ) : (
                      <Gem className="h-8 w-8" />
                    )
                  ) : (
                    <span className="text-gray-400">?</span>
                  )}
                </Button>
              ))}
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
                  Potential Winnings: {currentWinnings.toLocaleString()} $FUN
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

export default MinesGame;