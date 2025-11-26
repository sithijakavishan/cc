"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { GameCard, createDeck, shuffleDeck, calculateBaccaratHandValue } from "@/utils/baccarat";

export interface GameResult {
  betAmount: number;
  winningHand: "player" | "banker" | "tie";
  outcome: "win" | "lose" | "push";
  payout: number;
  timestamp: string;
}

export type GameState = "betting" | "dealing" | "gameOver";
export type BetType = "player" | "banker" | "tie";
export type Bets = Record<BetType, number>;

export const useBaccaratGame = () => {
  const { user, updateBalance, globalSettings } = useAuth();
  const [deck, setDeck] = useState<GameCard[]>([]);
  const [playerHand, setPlayerHand] = useState<GameCard[]>([]);
  const [bankerHand, setBankerHand] = useState<GameCard[]>([]);
  const [message, setMessage] = useState<string>("Place your bets!");
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [bets, setBets] = useState<Bets>({ player: 0, banker: 0, tie: 0 });
  // Removed: const [lastBets, setLastBets] = useState<Bets>({ player: 0, banker: 0, tie: 0 });

  const [betAmount, setBetAmount] = useState<number>(10); // Current chip denomination for placing bets
  const [gameState, setGameState] = useState<GameState>("betting");
  const [currentBetOn, setCurrentBetOn] = useState<BetType | null>(null); // Tracks last clicked bet zone
  const [totalBet, setTotalBet] = useState<number>(0);

  // Animation states
  const [animatePlayerCardIndex, setAnimatePlayerCardIndex] = useState<number | null>(null);
  const [animateBankerCardIndex, setAnimateBankerCardIndex] = useState<number | null>(null);

  // GameOutcomeDisplay states
  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0);
  const [lastGameMessage, setLastGameMessage] = useState<string>("");
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false);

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
  }, []);

  useEffect(() => {
    initializeGame();
  }, [initializeGame]);

  useEffect(() => {
    const currentTotalBet = bets.player + bets.banker + bets.tie;
    setTotalBet(currentTotalBet);
  }, [bets]);

  const addGameResult = useCallback((outcome: "win" | "lose" | "push", netPayout: number, winningHand: BetType, totalBetMade: number) => {
    const newResult: GameResult = {
      betAmount: totalBetMade,
      winningHand: winningHand,
      outcome,
      payout: netPayout,
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));
  }, []);

  const determineWinner = useCallback((pHand: GameCard[], bHand: GameCard[], currentRoundBets: Bets) => {
    const playerFinalValue = calculateBaccaratHandValue(pHand);
    const bankerFinalValue = calculateBaccaratHandValue(bHand);

    console.log("--- Baccarat Determine Winner Debug ---");
    console.log("Player Hand:", pHand, "Value:", playerFinalValue);
    console.log("Banker Hand:", bHand, "Value:", bankerFinalValue);
    console.log("Current Round Bets:", currentRoundBets); // Use currentRoundBets
    console.log("Global House Edge:", globalSettings.globalHouseEdge);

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
    console.log("Determined Winning Hand Type:", winningHandType);

    const totalInitialBet = currentRoundBets.player + currentRoundBets.banker + currentRoundBets.tie; // Use currentRoundBets
    let grossWinnings = 0; // This will be the total amount returned, including original bet

    if (winningHandType === "player") {
      if (currentRoundBets.player > 0) grossWinnings += currentRoundBets.player * 2; // Player bet wins 1:1 (original bet + 1x profit)
      if (currentRoundBets.banker > 0) grossWinnings += currentRoundBets.banker * 0; // Banker bet loses
      if (currentRoundBets.tie > 0) grossWinnings += currentRoundBets.tie * 0; // Tie bet loses
    } else if (winningHandType === "banker") {
      if (currentRoundBets.player > 0) grossWinnings += currentRoundBets.player * 0; // Player bet loses
      if (currentRoundBets.banker > 0) grossWinnings += currentRoundBets.banker * 1.95; // Banker bet wins 1:1 minus 5% commission (original bet + 0.95x profit)
      if (currentRoundBets.tie > 0) grossWinnings += currentRoundBets.tie * 0; // Tie bet loses
    } else { // winningHandType === "tie"
      if (currentRoundBets.player > 0) grossWinnings += currentRoundBets.player * 1; // Player bet pushes (original bet returned)
      if (currentRoundBets.banker > 0) grossWinnings += currentRoundBets.banker * 1; // Banker bet pushes (original bet returned)
      if (currentRoundBets.tie > 0) grossWinnings += currentRoundBets.tie * 9;    // Tie bet wins 8:1 (original bet + 8x profit)
    }
    console.log("Gross Winnings (before house edge):", grossWinnings);

    let netProfitBeforeEdge = grossWinnings - totalInitialBet;
    console.log("Net Profit Before Edge:", netProfitBeforeEdge);

    if (netProfitBeforeEdge > 0) {
      const houseEdgeFactor = 1 - (globalSettings.globalHouseEdge / 100);
      netProfitBeforeEdge *= houseEdgeFactor;
      console.log("Net Profit After House Edge:", netProfitBeforeEdge);
    }
    
    const finalNetChange = netProfitBeforeEdge; // This is the actual profit/loss
    console.log("Final Net Change (profit/loss to add to user balance):", finalNetChange);

    updateBalance(finalNetChange); // Pass the actual net change to updateBalance

    setMessage(messageText);
    setGameState("gameOver");

    let outcome: "win" | "lose" | "push";
    if (finalNetChange > 0) outcome = "win"; // Player made a profit
    else if (finalNetChange < 0) outcome = "lose"; // Player lost money
    else outcome = "push"; // Player broke even
    console.log("Game Outcome:", outcome);

    addGameResult(outcome, finalNetChange, winningHandType, totalInitialBet);

    setLastGameOutcome(outcome);
    setLastGamePayout(finalNetChange); // Payout is the net change
    setLastGameBetAmount(totalInitialBet); // This is the total initial bet
    setLastGameMessage(messageText);

    setTimeout(() => {
      setShowOutcomeDisplay(true);
    }, 1500);
    console.log("--- End Determine Winner Debug ---");
  }, [updateBalance, globalSettings.globalHouseEdge, setGameState, addGameResult]); // Removed lastBets from dependencies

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

    // Check for naturals
    if (playerInitialValue >= 8 || bankerInitialValue >= 8) {
        setMessage("Checking for Naturals...");
        await new Promise(resolve => setTimeout(resolve, 1000));
    } else {
        // Player's third card rule
        if (playerInitialValue <= 5) {
            await animateCardDraw(setPlayerHand, setAnimatePlayerCardIndex, tempPlayerHand, tempDeck, 2, "Player draws a third card...");
        }
        
        // Banker's third card rule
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
    determineWinner(tempPlayerHand, tempBankerHand, currentRoundBets); // Pass currentRoundBets
  }, [setPlayerHand, setAnimatePlayerCardIndex, setBankerHand, setAnimateBankerCardIndex, setDeck, setMessage, determineWinner]);


  const dealCards = useCallback(async (currentRoundBets: Bets) => { // Accept currentRoundBets
    if (deck.length < 10) {
      setDeck(createDeck());
      toast.info("Shuffling the deck!");
      await new Promise(resolve => setTimeout(resolve, 500)); // Small delay after shuffle message
    }

    setGameState("dealing");
    setMessage("Dealing cards...");

    let newDeck = [...deck];
    let newPlayerHand: GameCard[] = [];
    let newBankerHand: GameCard[] = [];

    // Deal Player Card 1
    await new Promise(resolve => setTimeout(resolve, 500));
    newPlayerHand.push(newDeck.pop()!);
    setPlayerHand([...newPlayerHand]);
    setAnimatePlayerCardIndex(0);

    // Deal Banker Card 1
    await new Promise(resolve => setTimeout(resolve, 500));
    newBankerHand.push(newDeck.pop()!);
    setBankerHand([...newBankerHand]);
    setAnimateBankerCardIndex(0);

    // Deal Player Card 2
    await new Promise(resolve => setTimeout(resolve, 500));
    newPlayerHand.push(newDeck.pop()!);
    setPlayerHand([...newPlayerHand]);
    setAnimatePlayerCardIndex(1);

    // Deal Banker Card 2
    await new Promise(resolve => setTimeout(resolve, 500));
    newBankerHand.push(newDeck.pop()!);
    setBankerHand([...newBankerHand]);
    setAnimateBankerCardIndex(1);
    setDeck(newDeck); // Update deck after all initial cards are dealt

    // Reset animation indices after initial deal
    await new Promise(resolve => setTimeout(resolve, 500));
    setAnimatePlayerCardIndex(null);
    setAnimateBankerCardIndex(null);
    
    resolveGame(newPlayerHand, newBankerHand, newDeck, currentRoundBets); // Pass currentRoundBets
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

    // Pass the current 'bets' object directly
    updateBalance(-currentTotalBet); // Deduct total bet upfront
    setLastGameBetAmount(currentTotalBet);
    dealCards(bets); // Pass the current 'bets' object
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

  return {
    // State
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
    // Actions
    setBetAmount,
    handlePlaceBetZone,
    handleBetAndDeal,
    onUndoBet,
    onClearBets,
    initializeGame,
  };
};