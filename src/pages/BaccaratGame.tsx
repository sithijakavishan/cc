"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { History, Crown, XCircle, Hand, Info, Gem, Repeat2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay";
import CardDisplay from "@/components/CardDisplay";
import GameControlsSidebar from "@/components/GameControlsSidebar";

interface GameCard {
  suit: string;
  rank: string;
  value: number;
}

type BetType = "player" | "banker" | "tie";

interface GameResult {
  betAmount: number; // Total amount bet this round
  winningHand: BetType; // The actual winner of the round
  outcome: "win" | "lose" | "push"; // Outcome from the player's perspective (net)
  payout: number; // Net change in balance
  timestamp: string;
}

const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const suits = ["♠", "♥", "♦", "♣"];

const createDeck = (): GameCard[] => {
  const deck: GameCard[] = [];
  for (const suit of suits) {
    for (const rank of ranks) {
      let value: number;
      if (["10", "J", "Q", "K"].includes(rank)) {
        value = 0;
      } else if (rank === "A") {
        value = 1;
      } else {
        value = parseInt(rank);
      }
      deck.push({ suit, rank, value });
    }
  }
  return shuffleDeck(deck);
};

const shuffleDeck = (deck: GameCard[]): GameCard[] => {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
};

const calculateBaccaratHandValue = (hand: GameCard[]): number => {
  const sum = hand.reduce((total, card) => total + card.value, 0);
  return sum % 10;
};

const BaccaratGame = () => {
  const { user, updateBalance } = useAuth();
  const [deck, setDeck] = useState<GameCard[]>([]);
  const [playerHand, setPlayerHand] = useState<GameCard[]>([]);
  const [bankerHand, setBankerHand] = useState<GameCard[]>([]);
  const [message, setMessage] = useState<string>("Place your bets!");
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [bets, setBets] = useState<Record<BetType, number>>({
    player: 0,
    banker: 0,
    tie: 0,
  });
  const [lastBets, setLastBets] = useState<Record<BetType, number>>({
    player: 0,
    banker: 0,
    tie: 0,
  });

  // Internal state for game controls
  const [betAmount, setBetAmount] = useState<number>(10);
  const [gameState, setGameState] = useState<"betting" | "dealing" | "gameOver">("betting");
  const [lastBetTypeClicked, setLastBetTypeClicked] = useState<BetType | null>(null);
  const [totalBet, setTotalBet] = useState<number>(0);

  // New state for animating individual cards
  const [animatePlayerCardIndex, setAnimatePlayerCardIndex] = useState<number | null>(null);
  const [animateBankerCardIndex, setAnimateBankerCardIndex] = useState<number | null>(null);

  // State for GameOutcomeDisplay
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
    setLastBetTypeClicked(null);
    setTotalBet(0);
  }, []);

  useEffect(() => {
    initializeGame();
  }, [initializeGame]);

  useEffect(() => {
    const currentTotalBet = bets.player + bets.banker + bets.tie;
    setTotalBet(currentTotalBet);
  }, [bets]);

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
    // Check if the current click would exceed balance
    const currentTotalBet = totalBet;
    if (user.balance < currentTotalBet + betAmount) {
      toast.error("Insufficient funds for this bet increment.");
      return;
    }

    setBets(prev => ({
      ...prev,
      [betType]: prev[betType] + betAmount,
    }));
    setLastBetTypeClicked(betType);
    setMessage(`Bet placed on ${betType.charAt(0).toUpperCase() + betType.slice(1)}!`);
  };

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

  const determineWinner = useCallback((pHand: GameCard[], bHand: GameCard[]) => {
    const playerFinalValue = calculateBaccaratHandValue(pHand);
    const bankerFinalValue = calculateBaccaratHandValue(bHand);

    let balanceChange = 0;
    let messageText = "";
    let winningHand: BetType;

    if (playerFinalValue === bankerFinalValue) {
      winningHand = "tie";
      messageText = "It's a Tie!";
    } else if (playerFinalValue > bankerFinalValue) {
      winningHand = "player";
      messageText = "Player Wins!";
    } else {
      winningHand = "banker";
      messageText = "Banker Wins!";
    }

    // --- Payout Calculation (Net Change) ---

    // 1. Deduct all initial bets from balanceChange (already done in handleBetAndDeal, but we calculate the net change here)
    // balanceChange starts at 0, representing the net profit/loss.

    // 2. Account for Player Bets
    if (lastBets.player > 0) {
      if (winningHand === "player") {
        balanceChange += lastBets.player * 2; // Player bet wins 1:1 (returns 2x stake)
      } else if (winningHand === "tie") {
        balanceChange += lastBets.player; // Player bet pushes (returns 1x stake)
      }
    }

    // 3. Account for Banker Bets
    if (lastBets.banker > 0) {
      if (winningHand === "banker") {
        balanceChange += lastBets.banker * 1.95; // Banker bet wins 1:1 minus 5% commission (returns 1.95x stake)
      } else if (winningHand === "tie") {
        balanceChange += lastBets.banker; // Banker bet pushes (returns 1x stake)
      }
    }

    // 4. Account for Tie Bets
    if (lastBets.tie > 0) {
      if (winningHand === "tie") {
        balanceChange += lastBets.tie * 9; // Tie bet wins 8:1 (returns 9x stake)
      }
    }
    
    // Now, calculate the true net profit/loss by subtracting the initial total bet.
    const netProfitLoss = balanceChange - lastGameBetAmount;

    updateBalance(netProfitLoss);

    setMessage(messageText);
    setGameState("gameOver");

    let outcome: "win" | "lose" | "push";
    if (netProfitLoss > 0) outcome = "win";
    else if (netProfitLoss < 0) outcome = "lose";
    else outcome = "push";

    addGameResult(outcome, netProfitLoss, winningHand, lastGameBetAmount);

    setLastGameOutcome(outcome);
    setLastGamePayout(netProfitLoss);
    setLastGameMessage(messageText);

    setTimeout(() => {
      setShowOutcomeDisplay(true);
    }, 1500);
  }, [lastBets, lastGameBetAmount, updateBalance, setGameState, addGameResult]);

  const resolveGame = useCallback(async (pHand: GameCard[], bHand: GameCard[], currentDeck: GameCard[]) => {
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
    };

    // Check for naturals
    if (playerInitialValue >= 8 || bankerInitialValue >= 8) {
      setMessage("Checking for Naturals...");
      await new Promise(resolve => setTimeout(resolve, 1000));
    } else {
      let playerDraws = false;
      // Player's third card rule
      if (playerInitialValue <= 5) {
        await animateCardDraw(setPlayerHand, setAnimatePlayerCardIndex, tempPlayerHand, tempDeck, 2, "Player draws a third card...");
        playerDraws = true;
      }
      
      // Banker's third card rule
      const playerThirdCardValue = playerDraws ? tempPlayerHand[2].value : -1;
      const bankerCurrentValue = calculateBaccaratHandValue(tempBankerHand);

      if (!playerDraws) {
          if (bankerCurrentValue <= 5) {
              await animateCardDraw(setBankerHand, setAnimateBankerCardIndex, tempBankerHand, tempDeck, 2, "Banker draws a third card...");
          }
      } else {
          // Player drew a card, Banker applies complex drawing rules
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
    }

    setDeck(tempDeck);

    await new Promise(resolve => setTimeout(resolve, 1000));
    determineWinner(tempPlayerHand, tempBankerHand);
  }, [setPlayerHand, setAnimatePlayerCardIndex, setBankerHand, setAnimateBankerCardIndex, setDeck, setMessage, determineWinner]);


  const dealCards = () => {
    if (deck.length < 10) {
      setDeck(createDeck());
      toast.info("Shuffling the deck!");
    }

    setGameState("dealing");
    setMessage("Dealing cards...");

    const newDeck = [...deck];
    const newPlayerHand: GameCard[] = [];
    const newBankerHand: GameCard[] = [];

    // Deal Player 1
    setTimeout(() => {
        newPlayerHand.push(newDeck.pop()!);
        setPlayerHand([...newPlayerHand]);
        setAnimatePlayerCardIndex(0);
    }, 500);
    // Deal Banker 1
    setTimeout(() => {
        newBankerHand.push(newDeck.pop()!);
        setBankerHand([...newBankerHand]);
        setAnimateBankerCardIndex(0);
    }, 1000);
    // Deal Player 2
    setTimeout(() => {
        newPlayerHand.push(newDeck.pop()!);
        setPlayerHand([...newPlayerHand]);
        setAnimatePlayerCardIndex(1);
    }, 1500);
    // Deal Banker 2
    setTimeout(() => {
        newBankerHand.push(newDeck.pop()!);
        setBankerHand([...newBankerHand]);
        setAnimateBankerCardIndex(1);
        setDeck(newDeck);

        // Resolve game after initial deal animation finishes
        setTimeout(() => {
            setAnimatePlayerCardIndex(null);
            setAnimateBankerCardIndex(null);
            resolveGame(newPlayerHand, newBankerHand, newDeck);
        }, 500);
    }, 2000);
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

    setLastBets(bets);
    // Deduct the total bet from the user's balance immediately
    updateBalance(-currentTotalBet); 
    setLastGameBetAmount(currentTotalBet);
    dealCards();
  };

  const onUndoBet = () => {
    if (gameState !== "betting") return;
    if (lastBetTypeClicked && bets[lastBetTypeClicked] > 0) {
        // Find the specific amount to undo (should match the current betAmount)
        const amountToUndo = betAmount;
        
        // Ensure we don't drop below zero and only remove the last increment
        const newBetAmount = Math.max(0, bets[lastBetTypeClicked] - amountToUndo);

        setBets(prev => ({
            ...prev,
            [lastBetTypeClicked]: newBetAmount,
        }));
        
        // This is simplified: in a real UI, you'd track every chip placed.
        // For simplicity here, we assume undoing removes the *last* betAmount chip placed.
        // We don't reset lastBetTypeClicked in a simple undo.
        setMessage(`Last bet of ${amountToUndo} undone on ${lastBetTypeClicked}.`);
        
    } else {
      toast.info("No bets to undo.");
    }
  };

  const onClearBets = () => {
    if (gameState !== "betting") return;
    if (totalBet === 0) return;
    setBets({ player: 0, banker: 0, tie: 0 });
    setLastBetTypeClicked(null);
    setMessage("All bets cleared.");
  };

  const playerValue = calculateBaccaratHandValue(playerHand);
  const bankerValue = calculateBaccaratHandValue(bankerHand);

  return (
    <div className="flex min-h-[calc(100vh-64px)]">
      <GameControlsSidebar
        betAmount={betAmount}
        setBetAmount={setBetAmount}
        onPlaceBet={handleBetAndDeal}
        gameState={gameState}
        currentBetOn={lastBetTypeClicked}
        onUndoBet={onUndoBet}
        onClearBets={onClearBets}
        totalBet={totalBet}
      />
      <div className="flex-grow flex flex-col items-center justify-center p-4 bg-background text-foreground">
        <div className="relative w-full max-w-6xl aspect-[16/9] bg-gradient-to-br from-gray-800 to-gray-950 rounded-lg shadow-2xl flex flex-col justify-between items-center p-4 border border-gray-700">
          <div className="absolute inset-0 bg-gradient-to-br from-green-800 to-green-950 rounded-lg"></div>

          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-3xl font-bold text-yellow-400 animate-fade-in z-30">
            {message}
          </div>

          <div className="absolute top-1/4 left-1/4 -translate-x-1/2 flex flex-col items-center space-y-2 z-20">
            <div className="flex gap-2 justify-center">
              {playerHand.map((card, index) => (
                <CardDisplay
                  key={index}
                  card={card}
                  highlighted={gameState === "gameOver" && playerValue > bankerValue}
                  className={cn(animatePlayerCardIndex === index && "animate-deal-player-card")}
                  style={{ animationDelay: animatePlayerCardIndex === index ? "0s" : undefined }}
                />
              ))}
            </div>
            <div className="text-xl font-semibold text-gray-200 bg-gray-700 px-3 py-1 rounded-full">
              Player ({playerValue})
            </div>
          </div>

          <div className="absolute top-1/4 right-1/4 translate-x-1/2 flex flex-col items-center space-y-2 z-20">
            <div className="flex gap-2 justify-center">
              {bankerHand.map((card, index) => (
                <CardDisplay
                  key={index}
                  card={card}
                  highlighted={gameState === "gameOver" && bankerValue > playerValue}
                  className={cn(animateBankerCardIndex === index && "animate-deal-dealer-card")}
                  style={{ animationDelay: animateBankerCardIndex === index ? "0s" : undefined }}
                />
              ))}
            </div>
            <div className="text-xl font-semibold text-gray-200 bg-gray-700 px-3 py-1 rounded-full">
              Banker ({bankerValue})
            </div>
          </div>

          {gameState === "gameOver" && (
            <div className="absolute bottom-1/2 left-1/2 -translate-x-1/2 translate-y-1/2 bg-green-600 text-white px-4 py-2 rounded-md font-bold text-2xl z-30 animate-fade-in">
              {lastGameOutcome === "win" ? `+${lastGamePayout.toLocaleString()} $FUN` : lastGameOutcome === "lose" ? `-${(lastGamePayout * -1).toLocaleString()} $FUN` : "Push"}
            </div>
          )}

          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-4 z-10">
            <div
              className={cn(
                "w-40 h-28 rounded-lg border-2 flex flex-col items-center justify-center text-lg font-bold uppercase transition-all duration-200 cursor-pointer",
                "bg-blue-900/30 border-blue-800 text-blue-200 hover:bg-blue-800/50",
                (lastBetTypeClicked === "player" || bets.player > 0) && gameState === "betting" && "bg-blue-700 border-blue-500 text-white shadow-lg scale-105",
                gameState !== "betting" && "opacity-70 cursor-not-allowed"
              )}
              onClick={() => handlePlaceBetZone("player")}
            >
              Player
              <span className="text-sm font-normal mt-1">{bets.player.toLocaleString()} $FUN</span>
            </div>

            <div
              className={cn(
                "w-40 h-28 rounded-lg border-2 flex flex-col items-center justify-center text-lg font-bold uppercase transition-all duration-200 cursor-pointer",
                "bg-green-900/30 border-green-800 text-green-200 hover:bg-green-800/50",
                (lastBetTypeClicked === "tie" || bets.tie > 0) && gameState === "betting" && "bg-green-700 border-green-500 text-white shadow-lg scale-105",
                gameState !== "betting" && "opacity-70 cursor-not-allowed"
              )}
              onClick={() => handlePlaceBetZone("tie")}
            >
              Tie
              <span className="text-sm font-normal mt-1">{bets.tie.toLocaleString()} $FUN</span>
            </div>

            <div
              className={cn(
                "w-40 h-28 rounded-lg border-2 flex flex-col items-center justify-center text-lg font-bold uppercase transition-all duration-200 cursor-pointer",
                "bg-red-900/30 border-red-800 text-red-200 hover:bg-red-800/50",
                (lastBetTypeClicked === "banker" || bets.banker > 0) && gameState === "betting" && "bg-red-700 border-red-500 text-white shadow-lg scale-105",
                gameState !== "betting" && "opacity-70 cursor-not-allowed"
              )}
              onClick={() => handlePlaceBetZone("banker")}
            >
              Banker
              <span className="text-sm font-normal mt-1">{bets.banker.toLocaleString()} $FUN</span>
            </div>
          </div>

          <div className="absolute top-4 right-4 flex flex-col items-center space-y-1 z-20">
            <div className="w-16 h-24 rounded-lg shadow-md border card-back-pattern"></div>
            <span className="text-sm text-gray-400">Deck ({deck.length})</span>
          </div>
        </div>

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
    </div>
  );
};

export default BaccaratGame;