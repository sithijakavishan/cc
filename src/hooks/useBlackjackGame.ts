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
  autoCompleted?: boolean;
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
const LOCAL_STORAGE_ACTIVE_ROUND_KEY = "blackjackActiveRound";

interface ActiveRoundData {
  deck: GameCard[];
  playerHand: GameCard[];
  dealerHand: GameCard[];
  betAmount: number;
  betId: string;
  gameState: "dealing" | "playerTurn" | "dealerTurn";
  timestamp: number;
}

const isValidActiveRound = (data: unknown): data is ActiveRoundData => {
  if (!data || typeof data !== 'object') return false;
  const round = data as ActiveRoundData;
  return (
    Array.isArray(round.deck) &&
    Array.isArray(round.playerHand) &&
    Array.isArray(round.dealerHand) &&
    typeof round.betAmount === 'number' &&
    round.betAmount > 0 &&
    typeof round.betId === 'string' &&
    ['dealing', 'playerTurn', 'dealerTurn'].includes(round.gameState) &&
    typeof round.timestamp === 'number' &&
    Date.now() - round.timestamp < 24 * 60 * 60 * 1000
  );
};

export const useBlackjackGame = () => {
  const { user, updateBalance, globalSettings, logBet } = useAuth();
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
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0);
  const [lastGameMessage, setLastGameMessage] = useState<string>("");
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false);
  const [lastBetId, setLastBetId] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Load preferences and check for active round on mount
  useEffect(() => {
    try {
      const storedPreferences = localStorage.getItem(LOCAL_STORAGE_PREFERENCES_KEY);
      if (storedPreferences) {
        const parsedPreferences = JSON.parse(storedPreferences);
        setBetAmount(parsedPreferences.betAmount || 10);
        setGameResults(parsedPreferences.gameResults || []);
      }

      const storedActiveRound = localStorage.getItem(LOCAL_STORAGE_ACTIVE_ROUND_KEY);
      if (storedActiveRound) {
        const parsedRound = JSON.parse(storedActiveRound);
        
        if (isValidActiveRound(parsedRound)) {
          setDeck(parsedRound.deck);
          setPlayerHand(parsedRound.playerHand);
          setDealerHand(parsedRound.dealerHand);
          setLastGameBetAmount(parsedRound.betAmount);
          setLastBetId(parsedRound.betId);
          setAnimatePlayerCardIndex(null);
          setAnimateDealerCardIndex(null);
          
          // Handle refresh during different game states
          if (parsedRound.gameState === 'dealing') {
            // Just finish dealing, move to playerTurn and let player decide
            let playerHand = [...parsedRound.playerHand];
            let dealerHand = [...parsedRound.dealerHand];
            let deck = [...parsedRound.deck];
            
            // Complete initial hand if incomplete (get to 2 cards each)
            while (playerHand.length < 2 && deck.length > 0) {
              playerHand.push(deck.pop()!);
            }
            while (dealerHand.length < 2 && deck.length > 0) {
              dealerHand.push(deck.pop()!);
            }
            
            setPlayerHand(playerHand);
            setDealerHand(dealerHand);
            setDeck(deck);
            setGameState("playerTurn");
            setMessage("Your turn! Hit or Stand?");
            toast.info("Finished dealing. Your turn!");
            setIsInitialized(true);
            return;
          } else if (parsedRound.gameState === 'dealerTurn') {
            // Auto-complete: finish dealer's turn and game
            let playerHand = [...parsedRound.playerHand];
            let dealerHand = [...parsedRound.dealerHand];
            let deck = [...parsedRound.deck];
            
            const playerValue = calculateHandValue(playerHand);
            
            // Auto-play dealer hits
            let finalDealerHand = [...dealerHand];
            let finalDeck = [...deck];
            
            const autoPlayDealer = () => {
              while (calculateHandValue(finalDealerHand) < 17 && finalDeck.length > 0) {
                finalDealerHand.push(finalDeck.pop()!);
              }
              
              // Determine outcome
              const dealerFinalValue = calculateHandValue(finalDealerHand);
              let outcome: "win" | "lose" | "push";
              let basePayout = 0;
              let finalMessage = "";
              
              if (playerValue > 21) {
                outcome = "lose";
                finalMessage = "Auto-completed: You busted!";
              } else if (dealerFinalValue > 21) {
                outcome = "win";
                basePayout = parsedRound.betAmount * 2;
                finalMessage = "Auto-completed: Dealer busted! You win!";
              } else if (playerValue > dealerFinalValue) {
                outcome = "win";
                basePayout = parsedRound.betAmount * 2;
                finalMessage = "Auto-completed: You win!";
              } else if (dealerFinalValue > playerValue) {
                outcome = "lose";
                finalMessage = "Auto-completed: Dealer wins!";
              } else {
                outcome = "push";
                basePayout = parsedRound.betAmount;
                finalMessage = "Auto-completed: It's a push!";
              }
              
              // End game with outcome
              const houseEdge = globalSettings.globalHouseEdge;
              const houseEdgeFactor = 1 - (houseEdge / 100);
              let balanceChange = 0;
              
              if (outcome === "win") {
                const actualPayout = basePayout * houseEdgeFactor;
                balanceChange = actualPayout - parsedRound.betAmount;
                toast.success(`${finalMessage} Gained ${balanceChange.toLocaleString()} $USD.`);
              } else if (outcome === "lose") {
                balanceChange = -parsedRound.betAmount;
                toast.error(`${finalMessage} Lost ${parsedRound.betAmount.toLocaleString()} $USD.`);
              } else {
                balanceChange = 0;
                toast.info(`${finalMessage} Your bet is returned.`);
              }
              
              if (user) {
                updateBalance(balanceChange, outcome === "win" ? "game_win" : outcome === "lose" ? "game_loss" : "game_push", finalMessage, parsedRound.betId);
                const newResult: GameResult = {
                  betId: parsedRound.betId,
                  betAmount: parsedRound.betAmount,
                  outcome,
                  payout: balanceChange,
                  timestamp: new Date().toLocaleTimeString(),
                };
                setGameResults((prev) => [newResult, ...prev].slice(0, 10));
              }
              
              setLastGameOutcome(outcome);
              setLastGamePayout(balanceChange);
              setLastGameMessage(finalMessage);
              setShowOutcomeDisplay(true);
              // Clear the stored active round to prevent re-triggering
              localStorage.removeItem(LOCAL_STORAGE_ACTIVE_ROUND_KEY);
            };
            
            setGameState("gameOver");
            setTimeout(autoPlayDealer, 500);
            toast.info("Auto-completed dealer's turn.");
            setIsInitialized(true);
            return;
          }
          
          // Resume normal game state (playerTurn)
          setGameState(parsedRound.gameState);
          setMessage(parsedRound.gameState === 'playerTurn' ? "Your turn! Hit or Stand?" : "Resuming game...");
          toast.info("Resumed your blackjack hand.");
          setIsInitialized(true);
          return;
        } else {
          if (parsedRound && typeof parsedRound.betAmount === 'number' && parsedRound.betAmount > 0) {
            updateBalance(parsedRound.betAmount, "refund", "Refunded interrupted blackjack round", parsedRound.betId);
            toast.info(`Refunded ${parsedRound.betAmount} $USD from interrupted game.`);
          }
          localStorage.removeItem(LOCAL_STORAGE_ACTIVE_ROUND_KEY);
        }
      }
      
      setDeck(createDeck());
      setIsInitialized(true);
    } catch (error) {
      console.error("Failed to load Blackjack state:", error);
      localStorage.removeItem(LOCAL_STORAGE_ACTIVE_ROUND_KEY);
      setDeck(createDeck());
      setIsInitialized(true);
    }
  }, []);

  // Persist preferences (betAmount, gameResults)
  useEffect(() => {
    if (!isInitialized) return;
    const preferencesToSave = {
      betAmount,
      gameResults,
    };
    localStorage.setItem(LOCAL_STORAGE_PREFERENCES_KEY, JSON.stringify(preferencesToSave));
  }, [betAmount, gameResults, isInitialized]);

  // Persist active round during gameplay
  useEffect(() => {
    if (!isInitialized) return;
    
    if (gameState === 'dealing' || gameState === 'playerTurn' || gameState === 'dealerTurn') {
      const activeRound: ActiveRoundData = {
        deck,
        playerHand,
        dealerHand,
        betAmount: lastGameBetAmount,
        betId: lastBetId || '',
        gameState: gameState as "dealing" | "playerTurn" | "dealerTurn",
        timestamp: Date.now(),
      };
      localStorage.setItem(LOCAL_STORAGE_ACTIVE_ROUND_KEY, JSON.stringify(activeRound));
    } else {
      localStorage.removeItem(LOCAL_STORAGE_ACTIVE_ROUND_KEY);
    }
  }, [deck, playerHand, dealerHand, lastGameBetAmount, lastBetId, gameState, isInitialized]);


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
    setLastBetId(null); // Reset last bet ID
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
      setShowOutcomeDisplay(true);
    }, 1500);
  }, [globalSettings.globalHouseEdge, updateBalance, lastGameBetAmount, setGameResults, user, playerHand, dealerHand, logBet, lastBetId]);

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
  }, [playerHand, endGame, lastGameBetAmount, dealerHand]); // Added dealerHand to dependencies

  const dealerTurn = useCallback(() => {
    setGameState("dealerTurn");
    let currentDealerHand = [...dealerHand];
    let currentDeck = [...deck];
    let iterations = 0;
    const maxIterations = 20;

    const playDealer = () => {
      iterations++;
      if (iterations > maxIterations) {
        console.warn("Dealer turn exceeded max iterations, resolving game");
        resolveGame(currentDealerHand);
        return;
      }

      if (currentDeck.length === 0) {
        setDeck(createDeck());
        currentDeck = createDeck();
        toast.info("Shuffling the deck!");
      }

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
    lastBetId, // Expose lastBetId for GameOutcomeDisplay
    playerValue,
    dealerVisibleValue,
    dealerFullValue,
    initializeGame,
    dealInitialCards,
    hit,
    stand,
  };
};