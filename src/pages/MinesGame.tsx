"use client";

import React, { useState, useCallback, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { Bomb, Gem, Play, DollarSign, History, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay";
// Removed: import { useSound } from "@/context/SoundContext";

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
  const { user, updateBalance, globalSettings } = useAuth();
  // Removed: const { play } = useSound(); // Use useSound hook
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
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false);

  const initializeGame = useCallback(() => {
    generateGrid(numberOfMines[0]);
    setGameState("betting");
    setCurrentMultiplier(1);
    setCellsClickedCount(0);
    setLastGameOutcome(null);
    setLastGameMessage("");
    setShowOutcomeDisplay(false);
  }, [numberOfMines]); // Depend on numberOfMines to regenerate grid correctly

  useEffect(() => {
    initializeGame();
  }, [initializeGame]);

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

  const calculatePotentialMultiplier = useCallback((safeClicks: number, totalTiles: number, totalMines: number): number => {
    if (safeClicks === 0) return 1;
    let multiplier = 1;
    for (let i = 0; i < safeClicks; i++) {
      multiplier *= (totalTiles - i) / (totalTiles - totalMines - i);
    }
    return multiplier;
  }, []);

  useEffect(() => {
    if (gameState === "playing") {
      setCurrentMultiplier(calculatePotentialMultiplier(cellsClickedCount, GRID_SIZE, numberOfMines[0]));
    }
  }, [cellsClickedCount, gameState, numberOfMines, calculatePotentialMultiplier]);

  const handleBetAmountChange = (value: number) => {
    if (gameState === "betting") {
      setBetAmount(Math.max(1, parseFloat(value.toFixed(2)))); // Ensure positive and 2 decimal places
    }
  };

  const handleBetAmountModifier = (modifier: "half" | "double" | "max") => {
    if (gameState !== "betting" || !user) return;
    setBetAmount(prev => {
      let newAmount = prev;
      if (modifier === "half") newAmount = Math.max(1, Math.floor(prev / 2));
      if (modifier === "double") newAmount = prev * 2;
      if (modifier === "max") newAmount = user.balance;
      return parseFloat(newAmount.toFixed(2));
    });
    // Removed: play("click"); // Play sound on bet amount modification
  };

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
    setLastGameOutcome(null);
    setLastGameMessage("");
    setShowOutcomeDisplay(false);
    toast.info(`Game started! Bet: ${betAmount} $FUN, Mines: ${numberOfMines[0]}`);
    // Removed: play("chip"); // Play sound for starting game/placing bet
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
      revealAllCells(); // Reveal all cells
      const messageText = `BOOM! You hit a mine and lost ${betAmount.toLocaleString()} $FUN.`;
      toast.error(messageText);
      addGameResult("hit_mine", 0);
      setLastGameOutcome("lose");
      setLastGamePayout(-betAmount);
      setLastGameBetAmount(betAmount);
      setLastGameMessage(messageText);
      // Removed: play("mineExplode"); // Play sound for mine hit
      setTimeout(() => {
        setShowOutcomeDisplay(true);
      }, 1500);
    } else {
      // Safe click
      setCellsClickedCount((prev) => prev + 1);
      // Multiplier will be updated by useEffect
      toast.success(`Safe! Potential winnings: ${(betAmount * calculatePotentialMultiplier(cellsClickedCount + 1, GRID_SIZE, numberOfMines[0])).toLocaleString()} $FUN`);
      // Removed: play("gemReveal"); // Play sound for safe tile reveal

      // Check if all safe cells are revealed
      const revealedSafeCells = newGrid.filter(cell => cell.isClicked && !cell.hasMine).length;
      if (revealedSafeCells === (GRID_SIZE - numberOfMines[0])) {
        // All safe cells revealed, auto cash out
        const finalMultiplier = calculatePotentialMultiplier(revealedSafeCells, GRID_SIZE, numberOfMines[0]);
        const houseEdgeFactor = 1 - (globalSettings.globalHouseEdge / 100);
        const winnings = betAmount * finalMultiplier * houseEdgeFactor;
        updateBalance(winnings);
        setGameState("gameOver");
        revealAllCells(); // Reveal all cells
        const messageText = `All safe cells revealed! Auto-cashed out ${winnings.toLocaleString()} $FUN.`;
        toast.success(messageText);
        addGameResult("cashed_out", winnings);
        setLastGameOutcome("cashed_out");
        setLastGamePayout(winnings - betAmount);
        setLastGameBetAmount(betAmount);
        setLastGameMessage(messageText);
        // Removed: play("cashOut"); // Play sound for cash out
        setTimeout(() => {
          setShowOutcomeDisplay(true);
        }, 1500);
      }
    }
  };

  const handleCashOut = () => {
    if (gameState !== "playing" || cellsClickedCount === 0) {
      toast.error("You need to click at least one safe cell to cash out.");
      return;
    }
    const finalMultiplier = calculatePotentialMultiplier(cellsClickedCount, GRID_SIZE, numberOfMines[0]);
    const houseEdgeFactor = 1 - (globalSettings.globalHouseEdge / 100);
    const winnings = betAmount * finalMultiplier * houseEdgeFactor;
    updateBalance(winnings);
    setGameState("gameOver");
    revealAllCells(); // Reveal all cells
    const messageText = `Cashed out! You won ${winnings.toLocaleString()} $FUN.`;
    toast.success(messageText);
    addGameResult("cashed_out", winnings);
    setLastGameOutcome("cashed_out");
    setLastGamePayout(winnings - betAmount);
    setLastGameBetAmount(betAmount);
    setLastGameMessage(messageText);
    // Removed: play("cashOut"); // Play sound for cash out
    setTimeout(() => {
      setShowOutcomeDisplay(true);
    }, 1500);
  };

  const handlePickRandomTile = () => {
    if (gameState !== "playing") {
      toast.error("Start a game first to pick a random tile.");
      return;
    }
    const unrevealedCells = grid.filter(cell => !cell.isRevealed);
    if (unrevealedCells.length === 0) {
      toast.info("No more unrevealed tiles left!");
      return;
    }
    const randomIndex = Math.floor(Math.random() * unrevealedCells.length);
    const randomCellId = unrevealedCells[randomIndex].id;
    toast.info("Picking a random unrevealed tile...");
    // Removed: play("click"); // Play sound for picking random tile
    handleCellClick(randomCellId);
  };

  const revealAllCells = () => {
    setGrid((prevGrid) =>
      prevGrid.map((cell) => ({ ...cell, isRevealed: true }))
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
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));
  };

  const potentialWinnings = betAmount * currentMultiplier * (1 - (globalSettings.globalHouseEdge / 100));
  // const nextMultiplier = calculatePotentialMultiplier(cellsClickedCount + 1, GRID_SIZE, numberOfMines[0]); // Not used directly in render

  return (
    <div className="flex flex-col items-center justify-center py-2 bg-gray-900 text-white"> {/* Reduced py-4 to py-2 */}
      <Card className="w-full max-w-md bg-gray-800 border-gray-700 shadow-2xl">
        <CardHeader className="text-center bg-gray-700 rounded-t-lg p-3"> {/* Reduced p-4 to p-3 */}
          <CardTitle className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-600"> {/* Reduced text-4xl to text-3xl */}
            Mines
          </CardTitle>
          <CardDescription className="text-base text-muted-foreground"> {/* Reduced text-lg to text-base */}
            Click cells to reveal multipliers and cash out before hitting a mine!
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col lg:flex-row gap-3 p-3 h-full"> {/* Reduced gap-4 to gap-3, p-4 to p-3 */}
          {/* Left Column: Controls and History */}
          <div className="w-full lg:w-1/3 space-y-2 bg-gray-900 p-3 rounded-lg border border-gray-700"> {/* Reduced space-y-4 to space-y-2, p-4 to p-3 */}
            <div className="flex justify-center gap-2 mb-2"> {/* Reduced mb-4 to mb-2 */}
              <Button variant="secondary" className="flex-1" disabled>Manual</Button>
            </div>

            {/* Bet Amount */}
            <div className="space-y-1"> {/* Reduced space-y-2 to space-y-1 */}
              <Label htmlFor="bet-amount" className="text-gray-300 text-sm">Bet Amount</Label> {/* Reduced text-base to text-sm */}
              <div className="flex items-center gap-1"> {/* Reduced gap-2 to gap-1 */}
                <Input
                  id="bet-amount"
                  type="number"
                  value={betAmount.toFixed(2)}
                  onChange={(e) => handleBetAmountChange(parseFloat(e.target.value) || 0)}
                  min="1"
                  step="0.01"
                  className="text-base text-center bg-gray-700 border-gray-600 text-white flex-grow" {/* Reduced text-lg to text-base */}
                  disabled={gameState !== "betting"}
                />
                <Button variant="outline" size="xs" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountModifier("half")} disabled={gameState !== "betting"}>1/2</Button> {/* Changed size="sm" to size="xs" */}
                <Button variant="outline" size="xs" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountModifier("double")} disabled={gameState !== "betting"}>2x</Button> {/* Changed size="sm" to size="xs" */}
                <Button variant="outline" size="xs" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => user && handleBetAmountModifier("max")} disabled={gameState !== "betting" || !user}>Max</Button> {/* Changed size="sm" to size="xs" */}
              </div>
            </div>

            {/* Mines / Gems */}
            <div className="grid grid-cols-2 gap-2"> {/* Reduced gap-4 to gap-2 */}
              <div className="space-y-1"> {/* Reduced space-y-2 to space-y-1 */}
                <Label className="text-gray-300 text-sm">Mines</Label> {/* Reduced text-base to text-sm */}
                <div className="flex items-center gap-1 bg-gray-700 p-1 rounded-md"> {/* Reduced gap-2 to gap-1, p-2 to p-1 */}
                  <Bomb className="h-4 w-4 text-red-500" /> {/* Reduced h-5 w-5 to h-4 w-4 */}
                  <Input
                    type="number"
                    value={numberOfMines[0]}
                    onChange={(e) => setNumberOfMines([parseFloat(e.target.value) || 1])}
                    min="1"
                    max={GRID_SIZE - 1}
                    step="1"
                    className="text-base text-center bg-transparent border-none text-white" {/* Reduced text-lg to text-base */}
                    disabled={gameState !== "betting"}
                  />
                </div>
                <Slider
                  min={1}
                  max={GRID_SIZE - 1}
                  step={1}
                  value={numberOfMines}
                  onValueChange={(value) => { setNumberOfMines(value); /* Removed: play("click"); */ }}
                  className="w-full"
                  disabled={gameState !== "betting"}
                />
              </div>
              <div className="space-y-1"> {/* Reduced space-y-2 to space-y-1 */}
                <Label className="text-gray-300 text-sm">Gems</Label> {/* Reduced text-base to text-sm */}
                <div className="flex items-center gap-1 bg-gray-700 p-1 rounded-md"> {/* Reduced gap-2 to gap-1, p-2 to p-1 */}
                  <Gem className="h-4 w-4 text-green-500" /> {/* Reduced h-5 w-5 to h-4 w-4 */}
                  <span className="text-base font-bold text-white flex-grow text-center"> {/* Reduced text-lg to text-base */}
                    {GRID_SIZE - numberOfMines[0]}
                  </span>
                </div>
              </div>
            </div>

            {/* Total Profit */}
            <div className="space-y-1"> {/* Reduced space-y-2 to space-y-1 */}
              <Label className="text-gray-300 text-sm">Total profit ({currentMultiplier.toFixed(2)}x)</Label> {/* Reduced text-base to text-sm */}
              <div className="flex items-center gap-1 bg-gray-700 p-1 rounded-md"> {/* Reduced gap-2 to gap-1, p-2 to p-1 */}
                <DollarSign className="h-4 w-4 text-green-500" /> {/* Reduced h-5 w-5 to h-4 w-4 */}
                <span className="text-base font-bold text-white flex-grow text-center"> {/* Reduced text-lg to text-base */}
                  {potentialWinnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $FUN
                </span>
              </div>
            </div>

            {gameState === "betting" && (
              <Button onClick={() => { handleStartGame(); /* Removed: play("click"); */ }} className="w-full text-base py-4 bg-green-600 hover:bg-green-700 text-white" disabled={!user}> {/* Reduced text-lg to text-base, py-6 to py-4 */}
                <Play className="mr-1 h-4 w-4" /> Start Game {/* Reduced mr-2 h-5 w-5 to mr-1 h-4 w-4 */}
              </Button>
            )}
            {gameState === "playing" && (
              <>
                <Button onClick={() => { handlePickRandomTile(); /* Removed: play("click"); */ }} className="w-full text-base py-4 bg-gray-600 hover:bg-gray-500 text-white"> {/* Reduced text-lg to text-base, py-6 to py-4 */}
                  <Sparkles className="mr-1 h-4 w-4" /> Pick random tile {/* Reduced mr-2 h-5 w-5 to mr-1 h-4 w-4 */}
                </Button>
                <Button onClick={() => { handleCashOut(); /* Removed: play("click"); */ }} className="w-full text-base py-4 bg-green-500 hover:bg-green-600 text-white"> {/* Reduced text-lg to text-base, py-6 to py-4 */}
                  <DollarSign className="mr-1 h-4 w-4" /> Cashout ({potentialWinnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $FUN) {/* Reduced mr-2 h-5 w-5 to mr-1 h-4 w-4 */}
                </Button>
              </>
            )}
            {!user && <p className="text-center text-xs text-red-500">Login to play</p>} {/* Reduced text-sm to text-xs */}

            <Separator className="bg-gray-600" />

            {/* Recent Games History */}
            <div className="space-y-1"> {/* Reduced space-y-2 to space-y-1 */}
                <h3 className="text-base font-semibold flex items-center gap-1 text-gray-200"> {/* Reduced text-xl to text-base, gap-2 to gap-1 */}
                    <History className="h-4 w-4" /> Recent Games {/* Reduced h-5 w-5 to h-4 w-4 */}
                </h3>
                <ScrollArea className="h-24 w-full rounded-md border border-gray-700 p-2 bg-gray-900"> {/* Reduced h-32 to h-24, p-4 to p-2 */}
                    {gameResults.length === 0 ? (
                        <p className="text-center text-muted-foreground text-xs">No recent games.</p> {/* Reduced text-sm to text-xs */}
                    ) : (
                        <div className="space-y-1"> {/* Reduced space-y-2 to space-y-1 */}
                            {gameResults.map((result, index) => (
                                <div
                                    key={index}
                                    className={`flex justify-between items-center text-xs ${ /* Reduced text-sm to text-xs */
                                        result.winnings >= 0 ? "text-green-500" : "text-red-500"
                                    }`}
                                >
                                    <span>
                                        {result.timestamp} - Bet: {result.betAmount.toLocaleString()} $FUN, Mines: {result.mines}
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

          {/* Right Column: Game Board and Live Info */}
          <div className="flex-1 flex flex-col items-center justify-center p-3 bg-gray-900 rounded-lg shadow-inner"> {/* Reduced p-4 to p-3 */}
            {/* Game Grid Container - ensures square aspect ratio and centers */}
            <div className="relative w-full max-w-xs aspect-square flex flex-col items-center justify-center"> {/* Changed max-w-sm to max-w-xs */}
              <div className="grid grid-cols-5 gap-[1px] p-0.5 bg-gray-900 rounded-lg shadow-inner w-full h-full"> {/* Reduced gap-[2px] to gap-[1px], p-1 to p-0.5 */}
                {grid.map((cell) => (
                  <Button
                    key={cell.id}
                    className={cn(
                      "relative flex items-center justify-center text-xl font-bold transition-all duration-150 overflow-hidden aspect-square w-full h-full", {/* Reduced text-2xl to text-xl */}
                      // Default unrevealed state
                      !cell.isRevealed && "bg-minesTile hover:bg-minesTile-hover", // Custom dark blue, no border
                      // Revealed safe cell (gem)
                      cell.isRevealed && !cell.hasMine && "bg-gradient-to-br from-green-500 to-emerald-700 text-white animate-scale-in", // Removed border
                      // Revealed mine cell (clicked)
                      cell.isRevealed && cell.hasMine && cell.isClicked && "bg-gradient-to-br from-red-600 to-red-800 text-white animate-scale-in", // Removed border
                      // Revealed mine cell (game over, unclicked)
                      gameState === "gameOver" && cell.hasMine && !cell.isClicked && "bg-gradient-to-br from-red-900 to-red-950 text-white opacity-80 animate-scale-in", // Removed border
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
                      <span className="text-gray-400"></span> // Empty for unrevealed
                    )}
                  </Button>
                ))}
              </div>
            </div>
            {gameState === "playing" && (
              <div className="mt-2 text-center"> {/* Reduced mt-4 to mt-2 */}
                <p className="text-base font-semibold text-muted-foreground"> {/* Reduced text-xl to text-base */}
                  Cells clicked: <span className="text-primary">{cellsClickedCount}</span>
                </p>
                <p className="text-xl font-bold text-yellow-400"> {/* Reduced text-2xl to text-xl */}
                  Current Multiplier: {currentMultiplier.toFixed(2)}x
                </p>
                <p className="text-2xl font-extrabold text-green-500"> {/* Reduced text-3xl to text-2xl */}
                  Potential Winnings: {potentialWinnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $FUN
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