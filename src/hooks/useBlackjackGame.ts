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
  betAmount: number;
  outcome: "win" | "lose" | "push" | "refunded"; // Added 'refunded' outcome
  payout: number;
  timestamp: string;
}

const ranks = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const suits = ["♠", "♥", "♦", "♣"];

const createDeck = (): GameCard[] => {
  const deck: GameCard[] = [];
  for (const suit of suits) {
    for (const rank of ranks) {
      let value: number;
      if (["J", "Q", "K"].includes(rank)) {
        value = 10;
      } else if (rank === "A") {
        value = 11; // Ace initially 11, can be 1 if hand busts
      } else {
        value = parseInt(rank);
      }
      deck.push({ suit, rank, value });
    }
  }
  return shuffleDeck(deck);
};

const shuffleDeck = (deck: GameCard[]): GameCard[] => {
  const array = [...deck]; // Create a copy to avoid mutating the original deck reference directly
  const randomBytes = new Uint32Array(array.length);
  window.crypto.getRandomValues(randomBytes); // Fill with cryptographically strong random numbers

  for (let i = array.length - 1; i > 0; i--) {
    // Use the randomBytes to get a random index
    const j = randomBytes[i] % (i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
};

const calculateHandValue = (hand: GameCard[]): number => {
  let value = hand.reduce((sum, card) => sum + card.value, 0);
  let aces = hand.filter(card => card.rank === "A").length;

  while (value > 21 && aces > 0) {
    value -= 10; // Change Ace from 11 to 1
    aces--;
  }
  return value;
};

const LOCAL_STORAGE_KEY = "blackjackGameState";

export const useBlackjackGame = () => {
  const { user, updateBalance, globalSettings } = useAuth();
  const [deck, setDeck] = useState<GameCard[]>([]);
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
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0); // Track bet for current round
  const [lastGameMessage, setLastGameMessage] = useState<string>("");
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false);

  // Load state from local storage on mount
  useEffect(() => {
    try {
      const storedState = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (storedState) {
        const parsedState = JSON.parse(storedState);
        setBetAmount(parsedState.betAmount || 10);
        setGameResults(parsedState.gameResults || []);
        // Reset active game state to 'betting' to avoid resuming mid-round
        setDeck(createDeck());
        setPlayerHand([]);
        setDealerHand([]);
        setGameState("betting");
        setMessage("Place your bet!");
        setAnimatePlayerCardIndex(null);
        setAnimateDealerCardIndex(null);
        setLastGameOutcome(null);
        setLastGameMessage("");
        setShowOutcomeDisplay(false);
        setLastGameBetAmount(0); // Ensure this is reset on load
        toast.info("Blackjack game state loaded. Starting a new round.");
      } else {
        initializeGame(); // If no stored state, initialize normally
      }
    } catch (error) {
      console.error("Failed to load Blackjack game state from local storage:", error);
      initializeGame(); // Fallback to initial state on error
    }
  }, []);

  // Save state to local storage whenever relevant state changes
  useEffect(() => {
    const stateToSave = {
      betAmount,
      gameResults,
    };
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(stateToSave));
  }, [betAmount, gameResults]);

  const initializeGame = useCallback(() => {
    setDeck(createDeck());
    setPlayerHand([]);
    setDealerHand([]);
    setGameState("betting");
    setMessage("Place your bet!");
    setAnimatePlayerCardIndex(null);
    setAnimateDealerCardIndex(null);
    setLastGameOutcome(null);
    setLastGameMessage("");
    setShowOutcomeDisplay(false);
    setLastGameBetAmount(0); // Reset last bet amount
    toast.info("Using cryptographically stronger randomness for card shuffling (client-side).");
  }, []);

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
    updateBalance(balanceChange);

    const newResult: GameResult = {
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
  }, [globalSettings.globalHouseEdge, updateBalance, lastGameBetAmount, setGameResults]);

  const resolveGame = useCallback((finalDealerHand: GameCard[]) => {
    const playerValue = calculateHandValue(playerHand);
    const dealerValue = calculateHandValue(finalDealerHand);

    let outcome: "win" | "lose" | "push";
    let basePayout = 0;
    let finalMessage = "";

    if (playerValue > 21) {
      outcome = "lose";
      finalMessage = "You busted!";
    } else if (dealerValue > 21) {
      outcome = "win";
      basePayout = lastGameBetAmount * 2;
      finalMessage = "Dealer busted! You win!";
    } else if (playerValue > dealerValue) {
      outcome = "win";
      basePayout = lastGameBetAmount * 2;
      finalMessage = "You win!";
    } else if (dealerValue > playerValue) {
      outcome = "lose";
      finalMessage = "Dealer wins!";
    } else {
      outcome = "push";
      basePayout = lastGameBetAmount;
      finalMessage = "It's a push!";
    }
    endGame(outcome, basePayout, finalMessage);
  }, [playerHand, endGame, lastGameBetAmount]);

  const dealerTurn = useCallback(() => {
    setGameState("dealerTurn");
    let currentDealerHand = [...dealerHand];
    let currentDeck = [...deck];

    const playDealer = () => {
      let dealerValue = calculateHandValue(currentDealerHand);
      if (dealerValue < 17) {
        setMessage("Dealer hits...");
        setTimeout(() => {
          const newCard = currentDeck.pop()!;
          currentDealerHand.push(newCard);
          setDealerHand([...currentDealerHand]);
          setDeck([...currentDeck]);
          setAnimateDealerCardIndex(currentDealerHand.length - 1);
          setTimeout(() => setAnimateDealerCardIndex(null), 500);
          playDealer();
        }, 1500);
      } else {
        resolveGame(currentDealerHand);
      }
    };
    playDealer();
  }, [dealerHand, deck, resolveGame]);

  const dealInitialCards = () => {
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
      
    if (deck.length < 10) {
        setDeck(createDeck());
        toast.info("Shuffling the deck!");
    }

    updateBalance(-betAmount);
    setLastGameBetAmount(betAmount); // Set the bet amount for the current round

    const newDeck = [...deck];
    const newPlayerHand: GameCard[] = [];
    const newDealerHand: GameCard[] = [];

    setGameState("dealing");
    setMessage("Dealing cards...");

    setTimeout(() => {
        newPlayerHand.push(newDeck.pop()!);
        setPlayerHand([...newPlayerHand]);
        setAnimatePlayerCardIndex(0);
    }, 500);

    setTimeout(() => {
        newDealerHand.push(newDeck.pop()!);
        setDealerHand([...newDealerHand]);
        setAnimateDealerCardIndex(0);
    }, 1000);

    setTimeout(() => {
        newPlayerHand.push(newDeck.pop()!);
        setPlayerHand([...newPlayerHand]);
        setAnimatePlayerCardIndex(1);
    }, 1500);

    setTimeout(() => {
        newDealerHand.push(newDeck.pop()!);
        setDealerHand([...newDealerHand]);
        setAnimateDealerCardIndex(1);
        setDeck(newDeck);
        
        setTimeout(() => {
            setAnimatePlayerCardIndex(null);
            setAnimateDealerCardIndex(null);
            
            const playerValue = calculateHandValue(newPlayerHand);
            const dealerFullValue = calculateHandValue(newDealerHand);

            if (playerValue === 21) {
                setMessage("Player has Blackjack! Revealing dealer's hand...");
                setGameState("dealerTurn");
                
                setTimeout(() => {
                    if (dealerFullValue === 21) {
                        endGame("push", betAmount, "Both have Blackjack! It's a push.");
                    } else {
                        endGame("win", betAmount * 2.5, "Blackjack! You win with Blackjack!");
                    }
                }, 1500);
            } else {
                setGameState("playerTurn");
                setMessage("Your turn!");
            }
        }, 500);
    }, 2000);
  };

  const hit = () => {
    if (gameState !== "playerTurn" || deck.length === 0) return;

    const newDeck = [...deck];
    const newCard = newDeck.pop()!;
    const newPlayerHand = [...playerHand, newCard];
    setPlayerHand(newPlayerHand);
    setDeck(newDeck);
    setAnimatePlayerCardIndex(newPlayerHand.length - 1);

    setTimeout(() => setAnimatePlayerCardIndex(null), 500);

    const playerValue = calculateHandValue(newPlayerHand);
    if (playerValue > 21) {
      endGame("lose", 0, "Bust! You went over 21.");
    } else if (playerValue === 21) {
      setMessage("21! Dealer's turn.");
      setTimeout(dealerTurn, 1000);
    }
  };

  const stand = () => {
    if (gameState !== "playerTurn") return;
    setMessage("You stand. Dealer's turn.");
    setTimeout(dealerTurn, 1000);
  };

  const playerValue = calculateHandValue(playerHand);
  const dealerVisibleValue = dealerHand.length > 0 ? calculateHandValue([dealerHand[0]]) : 0;
  const dealerFullValue = calculateHandValue(dealerHand);

  // Effect to handle unmounting during an active game
  useEffect(() => {
    return () => {
      // Check if the game was in an active state (not betting or game over)
      // and if a bet was placed for the current round (lastGameBetAmount > 0)
      if (gameState !== "betting" && gameState !== "gameOver" && lastGameBetAmount > 0) {
        // Refund the bet if the game was abandoned mid-round
        updateBalance(lastGameBetAmount);
        toast.info(`Your bet of ${lastGameBetAmount.toLocaleString()} $USD was refunded due to leaving the game mid-round.`);
        
        const newResult: GameResult = {
          betAmount: lastGameBetAmount,
          outcome: "refunded",
          payout: 0, // Net change is 0 after refund
          timestamp: new Date().toLocaleTimeString(),
        };
        setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));
      }
    };
  }, [gameState, lastGameBetAmount, updateBalance, setGameResults]);

  return {
    deck,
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
    playerValue,
    dealerVisibleValue,
    dealerFullValue,
    initializeGame,
    dealInitialCards,
    hit,
    stand,
  };
};