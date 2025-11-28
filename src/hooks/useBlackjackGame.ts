"use client";

import { useState, useEffect, useCallback, useRef } from "react"; // Import useRef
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

const LOCAL_STORAGE_PREFERENCES_KEY = "blackjackGamePreferences";
const LOCAL_STORAGE_ACTIVE_GAME_KEY = "blackjackActiveGameState";

export const useBlackjackGame = () => {
  const { user, updateBalance, globalSettings, logBet } = useAuth(); // Added logBet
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
  const [isDealerCardRevealing, setIsDealerCardRevealing] = useState(false); // New state for reveal animation

  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0); // Track bet for current round
  const [lastGameMessage, setLastGameMessage] = useState<string>("");
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false);
  const [lastBetId, setLastBetId] = useState<string | null>(null); // New: Store the betId for reporting

  const isMounted = useRef(true); // Ref to track if component is mounted

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Initialize game or load active state
  useEffect(() => {
    try {
      const storedActiveState = localStorage.getItem(LOCAL_STORAGE_ACTIVE_GAME_KEY);
      if (storedActiveState) {
        const parsedActiveState = JSON.parse(storedActiveState);
        setDeck(parsedActiveState.deck);
        setPlayerHand(parsedActiveState.playerHand);
        setDealerHand(parsedActiveState.dealerHand);
        setBetAmount(parsedActiveState.betAmount);
        setGameState(parsedActiveState.gameState);
        setGameResults(parsedActiveState.gameResults);
        setMessage(parsedActiveState.message);
        setLastGameBetAmount(parsedActiveState.lastGameBetAmount);
        setLastBetId(parsedActiveState.lastBetId); // Load lastBetId
        toast.info("Blackjack game resumed from previous state.");
      } else {
        const storedPreferences = localStorage.getItem(LOCAL_STORAGE_PREFERENCES_KEY);
        if (storedPreferences) {
          const parsedPreferences = JSON.parse(storedPreferences);
          setBetAmount(parsedPreferences.betAmount || 10);
          setGameResults(parsedPreferences.gameResults || []);
        }
        initializeGame(); // Initialize a new game if no active state
      }
    } catch (error) {
      console.error("Failed to load Blackjack game state from local storage:", error);
      initializeGame(); // Fallback to initial state on error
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
        deck,
        playerHand,
        dealerHand,
        betAmount,
        gameState,
        gameResults, // Include gameResults for consistency
        message,
        lastGameBetAmount,
        lastBetId, // Save lastBetId
      };
      localStorage.setItem(LOCAL_STORAGE_ACTIVE_GAME_KEY, JSON.stringify(activeStateToSave));
    } else if (gameState === "gameOver") {
      localStorage.removeItem(LOCAL_STORAGE_ACTIVE_GAME_KEY); // Clear active state after game over
    }
  }, [deck, playerHand, dealerHand, betAmount, gameState, gameResults, message, lastGameBetAmount, lastBetId]);


  const initializeGame = useCallback(() => {
    setDeck(createDeck());
    setPlayerHand([]);
    setDealerHand([]);
    setGameState("betting");
    setMessage("Place your bet!");
    setAnimatePlayerCardIndex(null);
    setAnimateDealerCardIndex(null);
    setIsDealerCardRevealing(false); // Reset reveal state
    setLastGameOutcome(null);
    setLastGameMessage("");
    setShowOutcomeDisplay(false);
    setLastGameBetAmount(0); // Reset last bet amount
    setLastBetId(null); // Reset last bet ID
    toast.info("Using cryptographically stronger randomness for card shuffling (client-side).");
  }, []);

  const endGame = useCallback((outcome: "win" | "lose" | "push", basePayout: number, finalMessage: string) => {
    if (!isMounted.current) return; // Prevent state update if unmounted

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
        playerFinalValue: calculateHandValue(playerHand),
        dealerFinalValue: calculateHandValue(dealerHand),
        houseEdge: globalSettings.globalHouseEdge,
      };
      // Log the final outcome of the bet
      logBet(user.id, "blackjack", lastGameBetAmount, outcome, balanceChange, betDetails);
    }

    const newResult: GameResult = {
      betId: lastBetId || "unknown", // Use the stored betId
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
      if (isMounted.current) setShowOutcomeDisplay(true);
    }, 1500);
  }, [globalSettings.globalHouseEdge, updateBalance, lastGameBetAmount, setGameResults, user, playerHand, dealerHand, logBet, lastBetId]);

  const resolveGame = useCallback((finalDealerHand: GameCard[]) => {
    if (!isMounted.current) return; // Prevent state update if unmounted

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
  }, [playerHand, endGame, lastGameBetAmount, dealerHand]); // Added dealerHand to dependencies

  const dealerTurn = useCallback(() => {
    if (!isMounted.current) return; // Prevent state update if unmounted

    setGameState("dealerTurn");
    setMessage("Dealer's turn. Revealing hidden card...");

    // Trigger reveal animation for dealer's second card
    setIsDealerCardRevealing(true);
    setTimeout(() => {
        if (!isMounted.current) return; // Check again after delay
        setIsDealerCardRevealing(false); // End animation
        let currentDealerHand = [...dealerHand];
        let currentDeck = [...deck];

        const playDealer = () => {
            if (!isMounted.current) return; // Check again before playing dealer
            let dealerValue = calculateHandValue(currentDealerHand);
            if (dealerValue < 17) {
                setMessage("Dealer hits...");
                setTimeout(() => {
                    if (!isMounted.current) return; // Check again before state update
                    const newCard = currentDeck.pop()!;
                    currentDealerHand.push(newCard);
                    setDealerHand([...currentDealerHand]);
                    setDeck([...currentDeck]);
                    setAnimateDealerCardIndex(currentDealerHand.length - 1);
                    setTimeout(() => { if (isMounted.current) setAnimateDealerCardIndex(null); }, 500);
                    playDealer();
                }, 1500);
            } else {
                resolveGame(currentDealerHand);
            }
        };
        playDealer();
    }, 600); // Wait for flip animation to complete before dealer starts hitting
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

    // Log the initial bet
    const betId = logBet(user.id, "blackjack", betAmount, "in_progress", -betAmount, { initialBet: betAmount });
    setLastBetId(betId); // Store betId for later use

    updateBalance(-betAmount, "game_bet", "Blackjack initial bet", betId);
    setLastGameBetAmount(betAmount); // Set the bet amount for the current round

    const newDeck = [...deck];
    const newPlayerHand: GameCard[] = [];
    const newDealerHand: GameCard[] = [];

    setGameState("dealing");
    setMessage("Dealing cards...");

    setTimeout(() => {
        if (!isMounted.current) return;
        newPlayerHand.push(newDeck.pop()!);
        setPlayerHand([...newPlayerHand]);
        setAnimatePlayerCardIndex(0);
    }, 500);

    setTimeout(() => {
        if (!isMounted.current) return;
        newDealerHand.push(newDeck.pop()!);
        setDealerHand([...newDealerHand]);
        setAnimateDealerCardIndex(0);
    }, 1000);

    setTimeout(() => {
        if (!isMounted.current) return;
        newPlayerHand.push(newDeck.pop()!);
        setPlayerHand([...newPlayerHand]);
        setAnimatePlayerCardIndex(1);
    }, 1500);

    setTimeout(() => {
        if (!isMounted.current) return;
        newDealerHand.push(newDeck.pop()!);
        setDealerHand([...newDealerHand]);
        setAnimateDealerCardIndex(1);
        setDeck(newDeck);
        
        setTimeout(() => {
            if (!isMounted.current) return;
            setAnimatePlayerCardIndex(null);
            setAnimateDealerCardIndex(null);
            
            const playerValue = calculateHandValue(newPlayerHand);
            const dealerFullValue = calculateHandValue(newDealerHand);

            if (playerValue === 21) {
                setMessage("Player has Blackjack! Revealing dealer's hand...");
                setGameState("dealerTurn"); // Temporarily set to dealerTurn to allow reveal
                
                // Trigger reveal animation for dealer's second card
                setIsDealerCardRevealing(true);
                setTimeout(() => {
                    if (!isMounted.current) return;
                    setIsDealerCardRevealing(false); // End animation
                    if (dealerFullValue === 21) {
                        endGame("push", betAmount, "Both have Blackjack! It's a push.");
                    } else {
                        endGame("win", betAmount * 2.5, "Blackjack! You win with Blackjack!");
                    }
                }, 600); // Match animation duration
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

    setTimeout(() => { if (isMounted.current) setAnimatePlayerCardIndex(null); }, 500);

    const playerValue = calculateHandValue(newPlayerHand);
    if (playerValue > 21) {
      endGame("lose", 0, "Bust! You went over 21.");
    } else if (playerValue === 21) {
      setMessage("21! Dealer's turn.");
      setTimeout(() => { if (isMounted.current) dealerTurn(); }, 1000);
    }
  };

  const stand = () => {
    if (gameState !== "playerTurn") return;
    setMessage("You stand. Dealer's turn.");
    setTimeout(() => { if (isMounted.current) dealerTurn(); }, 1000);
  };

  const playerValue = calculateHandValue(playerHand);
  const dealerVisibleValue = dealerHand.length > 0 ? calculateHandValue([dealerHand[0]]) : 0;
  const dealerFullValue = calculateHandValue(dealerHand);

  const isGameInProgress = gameState !== "betting" && gameState !== "gameOver";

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
    isDealerCardRevealing, // Expose new state
    lastGameOutcome,
    lastGamePayout,
    lastGameBetAmount,
    lastGameMessage,
    showOutcomeDisplay,
    lastBetId, // Expose lastBetId for GameOutcomeDisplay
    playerValue,
    dealerVisibleValue,
    dealerFullValue,
    initializeGame,
    dealInitialCards,
    hit,
    stand,
    isGameInProgress, // Expose this for navigation blocking
  };
};