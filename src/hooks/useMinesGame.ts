"use client";

import { useState, useCallback, useEffect } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

interface Cell {
  id: number;
  hasMine: boolean;
  isRevealed: boolean;
  isClicked: boolean;
}

interface GameResult {
  betId: string; // New: Unique ID for the bet
  betAmount: number;
  mines: number;
  cellsClicked: number;
  outcome: "cashed_out" | "hit_mine";
  winnings: number;
  timestamp: string;
}

const GRID_SIZE = 25; // 5x5 grid
const LOCAL_STORAGE_PREFERENCES_KEY = "minesGamePreferences";
const LOCAL_STORAGE_ACTIVE_GAME_KEY = "minesActiveGameState";

export const useMinesGame = () => {
  const { user, updateBalance, globalSettings, logBet } = useAuth(); // Added logBet
  const [betAmount, setBetAmount] = useState<number>(10);
  const [numberOfMines, setNumberOfMines] = useState<number[]>([3]);
  const [grid, setGrid] = useState<Cell[]>([]);
  const [gameState, setGameState] = useState<"betting" | "playing" | "gameOver">("betting");
  const [currentMultiplier, setCurrentMultiplier] = useState<number>(1);
  const [cellsClickedCount, setCellsClickedCount] = useState<number>(0);
  const [gameResults, setGameResults] = useState<GameResult[]>([]);

  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0); // Track bet for current round
  const [lastGameMessage, setLastGameMessage] = useState<string>("");
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false);
  const [lastBetId, setLastBetId] = useState<string | null>(null); // New: Store the betId for reporting

  // Initialize game or load active state
  useEffect(() => {
    try {
      const storedActiveState = localStorage.getItem(LOCAL_STORAGE_ACTIVE_GAME_KEY);
      if (storedActiveState) {
        const parsedActiveState = JSON.parse(storedActiveState);
        setBetAmount(parsedActiveState.betAmount);
        setNumberOfMines(parsedActiveState.numberOfMines);
        setGrid(parsedActiveState.grid);
        // Auto-resolve by cashing out when resuming
        if (parsedActiveState.gameState === 'playing') {
          setGameState('gameOver');
          const payout = parsedActiveState.lastGameBetAmount * parsedActiveState.currentMultiplier;
          setLastGamePayout(payout);
          setLastGameMessage("Game auto-resolved: You cashed out!");
          toast.info("Mines game auto-resolved - auto-cashing out.");
        } else {
          setGameState(parsedActiveState.gameState);
        }
        setCurrentMultiplier(parsedActiveState.currentMultiplier);
        setCellsClickedCount(parsedActiveState.cellsClickedCount);
        setGameResults(parsedActiveState.gameResults);
        setLastGameBetAmount(parsedActiveState.lastGameBetAmount);
        setLastBetId(parsedActiveState.lastBetId);
      } else {
        const storedPreferences = localStorage.getItem(LOCAL_STORAGE_PREFERENCES_KEY);
        if (storedPreferences) {
          const parsedPreferences = JSON.parse(storedPreferences);
          setBetAmount(parsedPreferences.betAmount || 10);
          setNumberOfMines(parsedPreferences.numberOfMines || [3]);
          setGameResults(parsedPreferences.gameResults || []);
        }
        initializeGame(); // Initialize a new game if no active state
      }
    } catch (error) {
      console.error("Failed to load Mines game state from local storage:", error);
      initializeGame(); // Fallback to initial state on error
    }
  }, []);

  // Persist preferences (betAmount, numberOfMines, gameResults) to local storage
  useEffect(() => {
    const preferencesToSave = {
      betAmount,
      numberOfMines,
      gameResults,
    };
    localStorage.setItem(LOCAL_STORAGE_PREFERENCES_KEY, JSON.stringify(preferencesToSave));
  }, [betAmount, numberOfMines, gameResults]);

  // Persist active game state to local storage
  useEffect(() => {
    if (gameState === "playing") {
      const activeStateToSave = {
        betAmount,
        numberOfMines,
        grid,
        gameState,
        currentMultiplier,
        cellsClickedCount,
        gameResults, // Include gameResults for consistency
        lastGameBetAmount,
        lastBetId, // Save lastBetId
      };
      localStorage.setItem(LOCAL_STORAGE_ACTIVE_GAME_KEY, JSON.stringify(activeStateToSave));
    } else if (gameState === "gameOver") {
      localStorage.removeItem(LOCAL_STORAGE_ACTIVE_GAME_KEY); // Clear active state after game over
    }
  }, [betAmount, numberOfMines, grid, gameState, currentMultiplier, cellsClickedCount, gameResults, lastGameBetAmount, lastBetId]);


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

  const initializeGame = useCallback(() => {
    generateGrid(numberOfMines[0]);
    setGameState("betting");
    setCurrentMultiplier(1);
    setCellsClickedCount(0);
    setLastGameOutcome(null);
    setLastGameMessage("");
    setShowOutcomeDisplay(false);
    setLastGameBetAmount(0); // Reset last bet amount
    setLastBetId(null); // Reset last bet ID
  }, [numberOfMines, generateGrid]);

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
      setBetAmount(Math.max(1, parseFloat(value.toFixed(2))));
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

    // Log the initial bet
    const betId = logBet(user.id, "mines", betAmount, "in_progress", -betAmount, { initialBet: betAmount, minesCount: numberOfMines[0] });
    setLastBetId(betId); // Store betId for later use

    updateBalance(-betAmount, "game_bet", "Mines initial bet", betId);
    setLastGameBetAmount(betAmount); // Set the bet amount for the current round

    generateGrid(numberOfMines[0]);
    setGameState("playing");
    setCurrentMultiplier(1);
    setCellsClickedCount(0);
    setLastGameOutcome(null);
    setLastGameMessage("");
    setShowOutcomeDisplay(false);
    toast.info(`Game started! Bet: ${betAmount} $USD, Mines: ${numberOfMines[0]}`);
  };

  const addGameResult = (outcome: "cashed_out" | "hit_mine", winnings: number) => {
    const newResult: GameResult = {
      betId: lastBetId || "unknown", // Use the stored betId
      betAmount: lastGameBetAmount, // Use lastGameBetAmount for consistency
      mines: numberOfMines[0],
      cellsClicked: cellsClickedCount,
      outcome,
      winnings,
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));
  };

  const revealAllCells = () => {
    setGrid((prevGrid) =>
      prevGrid.map((cell) => ({ ...cell, isRevealed: true }))
    );
  };

  const handleCellClick = (id: number) => {
    if (gameState !== "playing" || !user) return;

    const newGrid = grid.map((cell) =>
      cell.id === id ? { ...cell, isClicked: true, isRevealed: true } : cell
    );
    setGrid(newGrid);

    const clickedCell = newGrid[id];

    if (clickedCell.hasMine) {
      setGameState("gameOver");
      revealAllCells();
      const messageText = `BOOM! You hit a mine and lost ${lastGameBetAmount.toLocaleString()} $USD.`;
      toast.error(messageText);
      addGameResult("hit_mine", -lastGameBetAmount);
      setLastGameOutcome("lose");
      setLastGamePayout(-lastGameBetAmount);
      setLastGameBetAmount(lastGameBetAmount);
      setLastGameMessage(messageText);
      setShowOutcomeDisplay(true);

      const betDetails = {
        minesCount: numberOfMines[0],
        cellsClicked: cellsClickedCount,
        clickedCellId: id,
        gridState: newGrid.map(cell => ({ id: cell.id, hasMine: cell.hasMine, isRevealed: cell.isRevealed })),
        houseEdge: globalSettings.globalHouseEdge,
      };
      logBet(user.id, "mines", lastGameBetAmount, "hit_mine", -lastGameBetAmount, betDetails);

    } else {
      setCellsClickedCount((prev) => prev + 1);
      const potentialWinnings = (lastGameBetAmount * calculatePotentialMultiplier(cellsClickedCount + 1, GRID_SIZE, numberOfMines[0]) * (1 - (globalSettings.globalHouseEdge / 100)));
      toast.success(`Safe! Potential winnings: ${potentialWinnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $USD`);

      const revealedSafeCells = newGrid.filter(cell => cell.isClicked && !cell.hasMine).length;
      if (revealedSafeCells === (GRID_SIZE - numberOfMines[0])) {
        const finalMultiplier = calculatePotentialMultiplier(revealedSafeCells, GRID_SIZE, numberOfMines[0]);
        const houseEdgeFactor = 1 - (globalSettings.globalHouseEdge / 100);
        const totalWinnings = lastGameBetAmount * finalMultiplier * houseEdgeFactor;
        updateBalance(totalWinnings, "game_winnings", "Mines auto-cashout", lastBetId || undefined);
        setGameState("gameOver");
        revealAllCells();
        const messageText = `All safe cells revealed! Auto-cashed out ${totalWinnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $USD.`;
        toast.success(messageText);
        addGameResult("cashed_out", totalWinnings - lastGameBetAmount);
        setLastGameOutcome("cashed_out");
        setLastGamePayout(totalWinnings - lastGameBetAmount);
        setLastGameBetAmount(lastGameBetAmount);
        setLastGameMessage(messageText);
        setShowOutcomeDisplay(true);

        const betDetails = {
          minesCount: numberOfMines[0],
          cellsClicked: revealedSafeCells,
          finalMultiplier,
          gridState: newGrid.map(cell => ({ id: cell.id, hasMine: cell.hasMine, isRevealed: cell.isRevealed })),
          houseEdge: globalSettings.globalHouseEdge,
        };
        logBet(user.id, "mines", lastGameBetAmount, "cashed_out", totalWinnings - lastGameBetAmount, betDetails);
      }
    }
  };

  const handleCashOut = () => {
    if (gameState !== "playing" || cellsClickedCount === 0 || !user) {
      toast.error("You need to click at least one safe cell to cash out.");
      return;
    }
    const finalMultiplier = calculatePotentialMultiplier(cellsClickedCount, GRID_SIZE, numberOfMines[0]);
    const houseEdgeFactor = 1 - (globalSettings.globalHouseEdge / 100);
    const totalWinnings = lastGameBetAmount * finalMultiplier * houseEdgeFactor;
    updateBalance(totalWinnings, "game_winnings", "Mines cashout", lastBetId || undefined);
    setGameState("gameOver");
    revealAllCells();
    const messageText = `Cashed out! You won ${totalWinnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} $USD.`;
    toast.success(messageText);
    addGameResult("cashed_out", totalWinnings - lastGameBetAmount);
    setLastGameOutcome("cashed_out");
    setLastGamePayout(totalWinnings - lastGameBetAmount);
    setLastGameBetAmount(lastGameBetAmount);
    setLastGameMessage(messageText);
    setShowOutcomeDisplay(true);

    const betDetails = {
      minesCount: numberOfMines[0],
      cellsClicked: cellsClickedCount,
      finalMultiplier,
      gridState: grid.map(cell => ({ id: cell.id, hasMine: cell.hasMine, isRevealed: cell.isRevealed })),
      houseEdge: globalSettings.globalHouseEdge,
    };
    logBet(user.id, "mines", lastGameBetAmount, "cashed_out", totalWinnings - lastGameBetAmount, betDetails);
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
    handleCellClick(randomCellId);
  };

  const potentialWinnings = lastGameBetAmount * currentMultiplier * (1 - (globalSettings.globalHouseEdge / 100));

  return {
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
    lastBetId, // Expose lastBetId for GameOutcomeDisplay
    potentialWinnings,
    initializeGame,
    handleBetAmountChange,
    handleBetAmountModifier,
    handleStartGame,
    handleCellClick,
    handleCashOut,
    handlePickRandomTile,
  };
};