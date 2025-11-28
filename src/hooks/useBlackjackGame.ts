"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

interface GameCard {
  suit: string;
  rank: string;
  value: number;
}

interface GameResult {
  betId: string; // New: Unique ID for the bet
  betAmount: number;
  outcome: "win" | "lose" | "push";
  payout: number;
  timestamp: string;
}

// Server URL for API calls
const SERVER_URL = "http://localhost:3001";

const LOCAL_STORAGE_PREFERENCES_KEY = "blackjackGamePreferences";
const LOCAL_STORAGE_ACTIVE_GAME_KEY = "blackjackActiveGameState";

export const useBlackjackGame = () => {
  const { user, updateBalance, globalSettings, logBet } = useAuth();
  const [playerHand, setPlayerHand] = useState<GameCard[]>([]);
  const [dealerHand, setDealerHand] = useState<GameCard[]>([]);
  const [betAmount, setBetAmount] = useState<number>(10);
  const [gameState, setGameState] = useState<"betting" | "dealing" | "playerTurn" | "dealerTurn" | "gameOver">(
    "betting"
  );
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [message, setMessage] = useState<string>("Place your bet!");

  const [animatePlayerCardIndex, setAnimatePlayerCardIndex] = useState<number | null>(null);
  const [animateDealerCardIndex, setAnimateDealerCardIndex] = useState<number | null>(null);

  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0);
  const [lastGameMessage, setLastGameMessage] = useState<string>("");
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false);
  const [lastBetId, setLastBetId] = useState<string | null>(null);

  // Helper to calculate hand value (client-side display only, server determines actual)
  const calculateHandValueClient = useCallback((hand: GameCard[]): number => {
    let value = hand.reduce((sum, card) => sum + card.value, 0);
    let aces = hand.filter(card => card.rank === "A").length;
  
    while (value > 21 && aces > 0) {
      value -= 10; // Change Ace from 11 to 1
      aces--;
    }
    return value;
  }, []);

  // Initialize game or load active state
  useEffect(() => {
    try {
      const storedActiveState = localStorage.getItem(LOCAL_STORAGE_ACTIVE_GAME_KEY);
      if (storedActiveState) {
        const parsedActiveState = JSON.parse(storedActiveState);
        setPlayerHand(parsedActiveState.playerHand);
        setDealerHand(parsedActiveState.dealerHand);
        setBetAmount(parsedActiveState.betAmount);
        setGameState(parsedActiveState.gameState);
        setGameResults(parsedActiveState.gameResults);
        setMessage(parsedActiveState.message);
        setLastGameBetAmount(parsedActiveState.lastGameBetAmount);
        setLastBetId(parsedActiveState.lastBetId);
        toast.info("Blackjack game resumed from previous state.");
      } else {
        const storedPreferences = localStorage.getItem(LOCAL_STORAGE_PREFERENCES_KEY);
        if (storedPreferences) {
          const parsedPreferences = JSON.parse(storedPreferences);
          setBetAmount(parsedPreferences.betAmount || 10);
          setGameResults(parsedPreferences.gameResults || []);
        }
        initializeGame();
      }
    } catch (error) {
      console.error("Failed to load Blackjack game state from local storage:", error);
      initializeGame();
    }
  }, []);

  // Persist preferences (betAmount, gameResults) to local storage
  useEffect(() => {
    const preferencesToSave = {
      betAmount,
      gameResults,
    };
    localStorage.setItem(LOCAL_STORAGE_PREFERENCES_KEY, JSON.stringify(preferencesToSave));
  }, [betAmount, gameResults]);

  // Persist active game state to local storage
  useEffect(() => {
    if (gameState !== "betting" && gameState !== "gameOver") {
      const activeStateToSave = {
        playerHand,
        dealerHand,
        betAmount,
        gameState,
        gameResults,
        message,
        lastGameBetAmount,
        lastBetId,
      };
      localStorage.setItem(LOCAL_STORAGE_ACTIVE_GAME_KEY, JSON.stringify(activeStateToSave));
    } else if (gameState === "gameOver") {
      localStorage.removeItem(LOCAL_STORAGE_ACTIVE_GAME_KEY);
    }
  }, [playerHand, dealerHand, betAmount, gameState, gameResults, message, lastGameBetAmount, lastBetId]);


  const initializeGame = useCallback(async () => {
    setPlayerHand([]);
    setDealerHand([]);
    setGameState("betting");
    setMessage("Place your bet!");
    setAnimatePlayerCardIndex(null);
    setAnimateDealerCardIndex(null);
    setLastGameOutcome(null);
    setLastGameMessage("");
    setShowOutcomeDisplay(false);
    setLastGameBetAmount(0);
    setLastBetId(null);

    // Reset game state on the server too
    if (user) {
      try {
        await fetch(`${SERVER_URL}/api/blackjack/reset`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user.id }),
        });
      } catch (error) {
        console.error("Failed to reset server game state:", error);
        // Don't toast here, as it might be expected if server is down
      }
    }
  }, [user]);

  const endGame = useCallback((outcome: "win" | "lose" | "push", basePayout: number, finalMessage: string) => {
    setGameState("gameOver");
    let balanceChange = 0;
    const houseEdge = globalSettings.globalHouseEdge;
    const houseEdgeFactor = 1 - (houseEdge / 100);

    if (outcome === "win") {
      const actualPayout = basePayout * houseEdgeFactor;
      balanceChange = actualPayout - lastGameBetAmount;
      toast.success(`${finalMessage} Gained ${balanceChange.toLocaleString()} $USD.`);
    } else if (outcome === "lose") {
      balanceChange = -lastGameBetAmount;
      toast.error(`${finalMessage} Lost ${lastGameBetAmount.toLocaleString()} $USD.`);
    } else { // push
      balanceChange = 0;
      toast.info(`${finalMessage} Your bet is returned.`);
    }
    
    if (user) {
      updateBalance(balanceChange, "game_winnings", `Blackjack game outcome: ${outcome}`, lastBetId || undefined);
      const betDetails = {
        playerHand: playerHand.map(card => ({ rank: card.rank, suit: card.suit })),
        dealerHand: dealerHand.map(card => ({ rank: card.rank, suit: card.suit })),
        playerFinalValue: calculateHandValueClient(playerHand),
        dealerFinalValue: calculateHandValueClient(dealerHand),
        houseEdge: globalSettings.globalHouseEdge,
      };
      logBet(user.id, "blackjack", lastGameBetAmount, outcome, balanceChange, betDetails);
    }

    const newResult: GameResult = {
      betId: lastBetId || "unknown",
      betAmount: lastGameBetAmount,
      outcome,
      payout: balanceChange,
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));

    setLastGameOutcome(outcome);
    setLastGamePayout(balanceChange);
    setLastGameBetAmount(lastGameBetAmount);
    setLastGameMessage(finalMessage);
    
    setTimeout(() => {
      setShowOutcomeDisplay(true);
    }, 1500);
  }, [globalSettings.globalHouseEdge, updateBalance, lastGameBetAmount, setGameResults, user, playerHand, dealerHand, logBet, lastBetId, calculateHandValueClient]);

  const dealerTurn = useCallback(async () => {
    setGameState("dealerTurn");
    setMessage("Dealer's turn...");

    try {
      const response = await fetch(`${SERVER_URL}/api/blackjack/dealerTurn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user?.id }),
      });
      const data = await response.json();

      if (response.ok) {
        setPlayerHand(data.playerHand);
        setDealerHand(data.dealerHand);
        setGameState(data.gameState);
        setMessage(data.message);
        if (data.outcome !== "none") {
          endGame(data.outcome, data.payout, data.message);
        }
      } else {
        toast.error(data.error || "Failed to complete dealer's turn.");
        setGameState("gameOver"); // Force game over on error
      }
    } catch (error) {
      console.error("Error during dealer's turn:", error);
      toast.error("Network error: Could not connect to the Blackjack server. Please ensure the server is running.");
      setGameState("gameOver"); // Force game over on network error
    }
  }, [user, endGame]);

  const dealInitialCards = async () => {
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
      
    setGameState("dealing");
    setMessage("Dealing cards...");

    try {
      const response = await fetch(`${SERVER_URL}/api/blackjack/deal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, betAmount }),
      });
      const data = await response.json();

      if (response.ok) {
        // Log the initial bet (client-side for now)
        const betId = logBet(user.id, "blackjack", betAmount, "in_progress", -betAmount, { initialBet: betAmount });
        setLastBetId(betId);
        updateBalance(-betAmount, "game_bet", "Blackjack initial bet", betId);
        setLastGameBetAmount(betAmount);

        setPlayerHand(data.playerHand);
        setDealerHand(data.dealerHand);
        setGameState(data.gameState);
        setMessage(data.message);

        // Animate cards
        setAnimatePlayerCardIndex(0);
        setTimeout(() => setAnimateDealerCardIndex(0), 500);
        setTimeout(() => setAnimatePlayerCardIndex(1), 1000);
        setTimeout(() => setAnimateDealerCardIndex(1), 1500);
        setTimeout(() => {
          setAnimatePlayerCardIndex(null);
          setAnimateDealerCardIndex(null);
          if (data.outcome !== "none") {
            endGame(data.outcome, data.payout, data.message);
          }
        }, 2000);

      } else {
        toast.error(data.error || "Failed to deal initial cards.");
        setGameState("betting"); // Return to betting state on error
      }
    } catch (error) {
      console.error("Error dealing initial cards:", error);
      toast.error("Network error: Could not connect to the Blackjack server. Please ensure the server is running.");
      setGameState("betting"); // Return to betting state on network error
    }
  };

  const hit = async () => {
    if (gameState !== "playerTurn") return;

    try {
      const response = await fetch(`${SERVER_URL}/api/blackjack/hit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user?.id }),
      });
      const data = await response.json();

      if (response.ok) {
        setPlayerHand(data.playerHand);
        setDealerHand(data.dealerHand); // Dealer hand might be updated if player busts
        setGameState(data.gameState);
        setMessage(data.message);
        setAnimatePlayerCardIndex(data.playerHand.length - 1); // Animate new card

        setTimeout(() => setAnimatePlayerCardIndex(null), 500);

        if (data.outcome !== "none") {
          endGame(data.outcome, data.payout, data.message);
        } else if (data.gameState === "dealerTurn") {
          setTimeout(dealerTurn, 1000);
        }
      } else {
        toast.error(data.error || "Failed to hit.");
      }
    } catch (error) {
      console.error("Error during hit action:", error);
      toast.error("Network error: Could not connect to the Blackjack server. Please ensure the server is running.");
    }
  };

  const stand = async () => {
    if (gameState !== "playerTurn") return;
    setMessage("You stand. Dealer's turn.");

    try {
      const response = await fetch(`${SERVER_URL}/api/blackjack/stand`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user?.id }),
      });
      const data = await response.json();

      if (response.ok) {
        setGameState(data.gameState);
        setMessage(data.message);
        setTimeout(dealerTurn, 1000);
      } else {
        toast.error(data.error || "Failed to stand.");
      }
    } catch (error) {
      console.error("Error during stand action:", error);
      toast.error("Network error: Could not connect to the Blackjack server. Please ensure the server is running.");
    }
  };

  const playerValue = calculateHandValueClient(playerHand);
  const dealerVisibleValue = dealerHand.length > 0 ? calculateHandValueClient([dealerHand[0]]) : 0;
  const dealerFullValue = calculateHandValueClient(dealerHand);

  return {
    playerHand,
    dealerHand,
    betAmount,
    setBetAmount,
    gameState,
    gameResults,
    message,
    animatePlayerCardIndex,
    animateDealerCardIndex,
    lastGameOutcome,
    lastGamePayout,
    lastGameBetAmount,
    lastGameMessage,
    showOutcomeDisplay,
    lastBetId,
    playerValue,
    dealerVisibleValue,
    dealerFullValue,
    initializeGame,
    dealInitialCards,
    hit,
    stand,
  };
};