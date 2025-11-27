"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { GameCard, createDeck, shuffleDeck, calculateBaccaratHandValue } from "@/utils/baccarat";

export interface GameResult {
  betAmount: number;
  winningHand: "player" | "banker" | "tie";
  outcome: "win" | "lose" | "push" | "refunded"; // Added 'refunded' outcome
  payout: number;
  timestamp: string;
}

export type GameState = "betting" | "dealing" | "gameOver";
export type BetType = "player" | "banker" | "tie";
export type Bets = Record<BetType, number>;

const LOCAL_STORAGE_KEY = "baccaratGameState";

export const useBaccaratGame = () => {
  const { user, updateBalance, globalSettings } = useAuth();
  const [deck, setDeck] = useState<GameCard[]>([]);
  const [playerHand, setPlayerHand] = useState<GameCard[]>([]);
  const [bankerHand, setBankerHand] = useState<GameCard[]>([]);
  const [message, setMessage] = useState<string>("Place your bets!");
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [bets, setBets] = useState<Bets>({ player: 0, banker: 0, tie: 0 });

  const [betAmount, setBetAmount] = useState<number>(10);
  const [gameState, setGameState] = useState<GameState>("betting");
  const [currentBetOn, setCurrentBetOn] = useState<BetType | null>(null);
  const [totalBet, setTotalBet] = useState<number>(0);

  const [animatePlayerCardIndex, setAnimatePlayerCardIndex] = useState<number | null>(null);
  const [animateBankerCardIndex, setAnimateBankerCardIndex] = useState<number | null>(null);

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
        // Reset active game state to 'betting'
        setDeck(createDeck());
        setPlayerHand([]);
        setBankerHand([]);
        setGameState("betting");
        setMessage("Place your bets!");
        setAnimatePlayerCardIndex(null);
        setAnimateBankerCardIndex(null);
        setLastGameOutcome(null);
        setLastGameMessage("");
        setShowOutcomeDisplay(false);
        setBets({ player: 0, banker: 0, tie: 0 });
        setCurrentBetOn(null);
        setTotalBet(0);
        setLastGameBetAmount(0); // Ensure this is reset on load
        toast.info("Baccarat game state loaded. Starting a new round.");
      } else {
        initializeGame(); // If no stored state, initialize normally
      }
    } catch (error) {
      console.error("Failed to load Baccarat game state from local storage:", error);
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
    setBankerHand([]);
    setGameState("betting");
    setMessage("Place your bets!");
    setAnimatePlayerCardIndex(null);
    setAnimateBankerCardIndex(null);
    setLastGameOutcome(null);
    setLastGameMessage("");
    setShowOutcomeDisplay(false);
    setBets({ player: 0, banker: 0, tie: 0 });
    setCurrentBetOn(null);
    setTotalBet(0);
    setLastGameBetAmount(0); // Reset last bet amount
  }, []);

  useEffect(() => {
    initializeGame();
  }, [initializeGame]);

  useEffect(() => {
    const currentTotalBet = bets.player + bets.banker + bets.tie;
    setTotalBet(currentTotalBet);
  }, [bets]);

  const addGameResult = useCallback((outcome: "win" | "lose" | "push" | "refunded", netPayout: number, winningHand: BetType, totalBetMade: number) => {
    const newResult: GameResult = {
      betAmount: totalBetMade,
      winningHand: winningHand,
      outcome,
      payout: netPayout,
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));
  }, [setGameResults]);

  const determineWinner = useCallback((pHand: GameCard[], bHand: GameCard[], currentRoundBets: Bets) => {
    const playerFinalValue = calculateBaccaratHandValue(pHand);
    const bankerFinalValue = calculateBaccaratHandValue(bHand);

    let messageText = "";
    let winningHandType: BetType;

    if (playerFinalValue === bankerFinalValue) {
      winningHandType = "tie";
      messageText = "It's a Tie!";
    } else if (playerFinalValue > bankerFinalValue) {
      winningHandType = "player";
      messageText = "Player Wins!";
    } else {
      winningHandType = "banker";
      messageText = "Banker Wins!";
    }

    const totalInitialBet = currentRoundBets.player + currentRoundBets.banker + currentRoundBets.tie;
    let grossWinnings = 0;

    if (winningHandType === "player") {
      if (currentRoundBets.player > 0) grossWinnings += currentRoundBets.player * 2;
    } else if (winningHandType === "banker") {
      if (currentRoundBets.banker > 0) grossWinnings += currentRoundBets.banker * 1.95;
    } else { // winningHandType === "tie"
      if (currentRoundBets.player > 0) grossWinnings += currentRoundBets.player * 1;
      if (currentRoundBets.banker > 0) grossWinnings += currentRoundBets.banker * 1;
      if (currentRoundBets.tie > 0) grossWinnings += currentRoundBets.tie * 9;
    }

    let netProfitBeforeEdge = grossWinnings - totalInitialBet;

    if (netProfitBeforeEdge > 0) {
      const houseEdgeFactor = 1 - (globalSettings.globalHouseEdge / 100);
      netProfitBeforeEdge *= houseEdgeFactor;
    }
    
    const finalNetChange = netProfitBeforeEdge;

    updateBalance(finalNetChange);

    setMessage(messageText);
    setGameState("gameOver");

    let outcome: "win" | "lose" | "push";
    if (finalNetChange > 0) outcome = "win";
    else if (finalNetChange < 0) outcome = "lose";
    else outcome = "push";

    addGameResult(outcome, finalNetChange, winningHandType, totalInitialBet);

    setLastGameOutcome(outcome);
    setLastGamePayout(finalNetChange);
    setLastGameBetAmount(totalInitialBet);
    setLastGameMessage(messageText);

    setTimeout(() => {
      setShowOutcomeDisplay(true);
    }, 1500);
  }, [updateBalance, globalSettings.globalHouseEdge, setGameState, addGameResult]);

  const resolveGame = useCallback(async (pHand: GameCard[], bHand: GameCard[], currentDeck: GameCard[], currentRoundBets: Bets) => {
    let tempPlayerHand = [...pHand];
    let tempBankerHand = [...bHand];
    let tempDeck = [...currentDeck];

    const playerInitialValue = calculateBaccaratHandValue(tempPlayerHand);
    const bankerInitialValue = calculateBaccaratHandValue(tempBankerHand);

    const animateCardDraw = async (
      handSetter: React.Dispatch<React.SetStateAction<GameCard[]>>,
      animateIndexSetter: React.Dispatch<React.SetStateAction<number | null>>,
      hand: GameCard[],
      deck: GameCard[],
      index: number,
      msg: string
    ) => {
      setMessage(msg);
      await new Promise(resolve => setTimeout(resolve, 1000));
      const newCard = deck.pop()!;
      hand.push(newCard);
      handSetter([...hand]);
      animateIndexSetter(index);
      await new Promise(resolve => setTimeout(resolve, 500));
      animateIndexSetter(null);
      return newCard;
    };

    if (playerInitialValue >= 8 || bankerInitialValue >= 8) {
        setMessage("Checking for Naturals...");
        await new Promise(resolve => setTimeout(resolve, 1000));
    } else {
        if (playerInitialValue <= 5) {
            await animateCardDraw(setPlayerHand, setAnimatePlayerCardIndex, tempPlayerHand, tempDeck, 2, "Player draws a third card...");
        }
        
        const playerThirdCardValue = tempPlayerHand.length === 3 ? tempPlayerHand[2].value : -1;
        const bankerCurrentValue = calculateBaccaratHandValue(tempBankerHand);

        if (
            (bankerCurrentValue <= 2) ||
            (bankerCurrentValue === 3 && playerThirdCardValue !== 8) ||
            (bankerCurrentValue === 4 && [2, 3, 4, 5, 6, 7].includes(playerThirdCardValue)) ||
            (bankerCurrentValue === 5 && [4, 5, 6, 7].includes(playerThirdCardValue)) ||
            (bankerCurrentValue === 6 && [6, 7].includes(playerThirdCardValue))
        ) {
            await animateCardDraw(setBankerHand, setAnimateBankerCardIndex, tempBankerHand, tempDeck, 2, "Banker draws a third card...");
        }
    }

    setDeck(tempDeck);

    await new Promise(resolve => setTimeout(resolve, 1000));
    determineWinner(tempPlayerHand, tempBankerHand, currentRoundBets);
  }, [setPlayerHand, setAnimatePlayerCardIndex, setBankerHand, setAnimateBankerCardIndex, setDeck, setMessage, determineWinner]);


  const dealCards = useCallback(async (currentRoundBets: Bets) => {
    if (deck.length < 10) {
      setDeck(createDeck());
      toast.info("Shuffling the deck!");
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    setGameState("dealing");
    setMessage("Dealing cards...");

    let newDeck = [...deck];
    let newPlayerHand: GameCard[] = [];
    let newBankerHand: GameCard[] = [];

    await new Promise(resolve => setTimeout(resolve, 500));
    newPlayerHand.push(newDeck.pop()!);
    setPlayerHand([...newPlayerHand]);
    setAnimatePlayerCardIndex(0);

    await new Promise(resolve => setTimeout(resolve, 500));
    newBankerHand.push(newDeck.pop()!);
    setBankerHand([...newBankerHand]);
    setAnimateBankerCardIndex(0);

    await new Promise(resolve => setTimeout(resolve, 500));
    newPlayerHand.push(newDeck.pop()!);
    setPlayerHand([...newPlayerHand]);
    setAnimatePlayerCardIndex(1);

    await new Promise(resolve => setTimeout(resolve, 500));
    newBankerHand.push(newDeck.pop()!);
    setBankerHand([...newBankerHand]);
    setAnimateBankerCardIndex(1);
    setDeck(newDeck);

    await new Promise(resolve => setTimeout(resolve, 500));
    setAnimatePlayerCardIndex(null);
    setAnimateBankerCardIndex(null);
    
    resolveGame(newPlayerHand, newBankerHand, newDeck, currentRoundBets);
  }, [deck, resolveGame]);

  const handlePlaceBetZone = (betType: BetType) => {
    if (gameState !== "betting") return;
    if (!user) {
      toast.error("You must be logged in to place a bet.");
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

    setBets(prev => ({
      ...prev,
      [betType]: prev[betType] + betAmount,
    }));
    setCurrentBetOn(betType);
    setMessage(`Bet placed on ${betType.charAt(0).toUpperCase() + betType.slice(1)}!`);
  };

  const handleBetAndDeal = () => {
    const currentTotalBet = bets.player + bets.banker + bets.tie;
    if (currentTotalBet === 0) {
      toast.error("Please place a bet on Player, Banker, or Tie.");
      return;
    }
    if (!user || user.balance < currentTotalBet) {
      toast.error("Insufficient funds for total bet.");
      return;
    }

    updateBalance(-currentTotalBet);
    setLastGameBetAmount(currentTotalBet); // Set the bet amount for the current round
    dealCards(bets);
  };

  const onUndoBet = () => {
    if (gameState !== "betting") return;
    if (currentBetOn && bets[currentBetOn] > 0) {
      setBets(prev => ({
        ...prev,
        [currentBetOn]: Math.max(0, prev[currentBetOn] - betAmount),
      }));
      setMessage("Last bet undone.");
    } else {
      toast.info("No bets to undo.");
    }
  };

  const onClearBets = () => {
    if (gameState !== "betting") return;
    setBets({ player: 0, banker: 0, tie: 0 });
    setCurrentBetOn(null);
    setMessage("All bets cleared.");
  };

  const playerValue = calculateBaccaratHandValue(playerHand);
  const bankerValue = calculateBaccaratHandValue(bankerHand);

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
          winningHand: "player", // Default for refunded, as actual winner is unknown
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
    bankerHand,
    message,
    gameResults,
    bets,
    betAmount,
    gameState,
    currentBetOn,
    totalBet,
    animatePlayerCardIndex,
    animateBankerCardIndex,
    lastGameOutcome,
    lastGamePayout,
    lastGameBetAmount,
    lastGameMessage,
    showOutcomeDisplay,
    playerValue,
    bankerValue,
    setBetAmount,
    handlePlaceBetZone,
    handleBetAndDeal,
    onUndoBet,
    onClearBets,
    initializeGame,
  };
};