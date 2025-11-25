"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { History, Crown, XCircle, Hand } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

interface Card {
  suit: string;
  rank: string;
  value: number;
}

interface GameResult {
  betAmount: number;
  outcome: "win" | "lose" | "push";
  payout: number;
  timestamp: string;
}

const ranks = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const suits = ["♠", "♥", "♦", "♣"];

const createDeck = (): Card[] => {
  const deck: Card[] = [];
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

const shuffleDeck = (deck: Card[]): Card[] => {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
};

const calculateHandValue = (hand: Card[]): number => {
  let value = hand.reduce((sum, card) => sum + card.value, 0);
  let aces = hand.filter(card => card.rank === "A").length;

  while (value > 21 && aces > 0) {
    value -= 10; // Change Ace from 11 to 1
    aces--;
  }
  return value;
};

const CardDisplay = ({ card, hidden = false }: { card: Card; hidden?: boolean }) => (
  <div
    className={cn(
      "relative w-16 h-24 md:w-20 md:h-28 lg:w-24 lg:h-32 bg-white rounded-lg shadow-md flex flex-col items-center justify-center text-lg md:text-xl lg:text-2xl font-bold",
      hidden && "bg-gray-700 text-gray-700"
    )}
    style={{
      color: card.suit === "♥" || card.suit === "♦" ? "red" : "black",
    }}
  >
    {!hidden ? (
      <>
        <span className="absolute top-1 left-1">{card.rank}</span>
        <span className="absolute bottom-1 right-1 transform rotate-180">{card.rank}</span>
        <span className="text-3xl md:text-4xl lg:text-5xl">{card.suit}</span>
      </>
    ) : (
      <span className="text-white text-4xl">?</span>
    )}
  </div>
);

const BlackjackGame = () => {
  const { user, updateBalance, globalSettings } = useAuth(); // Destructure globalSettings
  const [deck, setDeck] = useState<Card[]>([]);
  const [playerHand, setPlayerHand] = useState<Card[]>([]);
  const [dealerHand, setDealerHand] = useState<Card[]>([]);
  const [betAmount, setBetAmount] = useState<number>(10);
  const [gameState, setGameState] = useState<"betting" | "playerTurn" | "dealerTurn" | "gameOver">(
    "betting"
  );
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [message, setMessage] = useState<string>("");

  const initializeGame = useCallback(() => {
    setDeck(createDeck());
    setPlayerHand([]);
    setDealerHand([]);
    setGameState("betting");
    setMessage("Place your bet!");
  }, []);

  useEffect(() => {
    initializeGame();
  }, [initializeGame]);

  const endGame = useCallback((outcome: "win" | "lose" | "push", basePayout: number) => {
    setGameState("gameOver");
    let balanceChange = 0;
    const houseEdgeFactor = 1 - (globalSettings.globalHouseEdge / 100); // Convert percentage to factor

    if (outcome === "win") {
      const actualPayout = basePayout * houseEdgeFactor;
      balanceChange = actualPayout - betAmount;
      toast.success(`You ${outcome}! Gained ${balanceChange.toLocaleString()} $FUN.`);
    } else if (outcome === "lose") {
      balanceChange = -betAmount;
      toast.error(`You ${outcome}! Lost ${betAmount.toLocaleString()} $FUN.`);
    } else { // push
      balanceChange = 0;
      toast.info(`It's a ${outcome}! Your bet is returned.`);
    }
    updateBalance(balanceChange);

    const newResult: GameResult = {
      betAmount,
      outcome,
      payout: balanceChange,
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10)); // Keep last 10 results
  }, [betAmount, globalSettings.globalHouseEdge, updateBalance]);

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
      
    if (deck.length < 10) { // Reshuffle if deck is low
        setDeck(createDeck());
        toast.info("Shuffling the deck!");
    }

    const newDeck = [...deck];
    const newPlayerHand: Card[] = [];
    const newDealerHand: Card[] = [];

    newPlayerHand.push(newDeck.pop()!);
    newDealerHand.push(newDeck.pop()!);
    newPlayerHand.push(newDeck.pop()!);
    newDealerHand.push(newDeck.pop()!);

    setPlayerHand(newPlayerHand);
    setDealerHand(newDealerHand);
    setDeck(newDeck);
    setGameState("playerTurn");
    setMessage("Your turn!");

    // Check for immediate blackjack
    const playerValue = calculateHandValue(newPlayerHand);
    const dealerValue = calculateHandValue([newDealerHand[0]]); // Only visible card
    
    if (playerValue === 21) {
        if (dealerValue === 11) { // Dealer has Ace, potential for dealer blackjack
            setMessage("Checking for dealer blackjack...");
            setTimeout(() => {
                const fullDealerValue = calculateHandValue(newDealerHand);
                if (fullDealerValue === 21) {
                    endGame("push", betAmount);
                    setMessage("Both have Blackjack! It's a push.");
                } else {
                    endGame("win", betAmount * 2.5); // Blackjack pays 1.5x bet (total 2.5x original bet)
                    setMessage("Blackjack! You win!");
                }
            }, 1500);
        } else {
            endGame("win", betAmount * 2.5); // Blackjack pays 1.5x bet (total 2.5x original bet)
            setMessage("Blackjack! You win!");
        }
    }
  };

  const hit = () => {
    if (gameState !== "playerTurn" || deck.length === 0) return;

    const newDeck = [...deck];
    const newPlayerHand = [...playerHand, newDeck.pop()!];
    setPlayerHand(newPlayerHand);
    setDeck(newDeck);

    const playerValue = calculateHandValue(newPlayerHand);
    if (playerValue > 21) {
      setMessage("Bust! You went over 21.");
      endGame("lose", 0);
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

  const dealerTurn = useCallback(() => {
    setGameState("dealerTurn");
    let currentDealerHand = [...dealerHand];
    let currentDeck = [...deck];

    const playDealer = () => {
      let dealerValue = calculateHandValue(currentDealerHand);
      if (dealerValue < 17) {
        setMessage("Dealer hits...");
        setTimeout(() => {
          currentDealerHand.push(currentDeck.pop()!);
          setDealerHand([...currentDealerHand]);
          setDeck([...currentDeck]);
          playDealer(); // Recurse to continue dealer's turn
        }, 1500);
      } else {
        // Dealer stands or busts
        resolveGame(currentDealerHand);
      }
    };
    playDealer();
  }, [dealerHand, deck, resolveGame]);

  const resolveGame = useCallback((finalDealerHand: Card[]) => {
    const playerValue = calculateHandValue(playerHand);
    const dealerValue = calculateHandValue(finalDealerHand);

    let outcome: "win" | "lose" | "push";
    let basePayout = 0;

    if (playerValue > 21) {
      outcome = "lose";
      setMessage("You busted!");
    } else if (dealerValue > 21) {
      outcome = "win";
      basePayout = betAmount * 2;
      setMessage("Dealer busted! You win!");
    } else if (playerValue > dealerValue) {
      outcome = "win";
      basePayout = betAmount * 2;
      setMessage("You win!");
    } else if (dealerValue > playerValue) {
      outcome = "lose";
      setMessage("Dealer wins!");
    } else {
      outcome = "push";
      basePayout = betAmount;
      setMessage("It's a push!");
    }
    endGame(outcome, basePayout);
  }, [betAmount, playerHand, endGame]);

  const playerValue = calculateHandValue(playerHand);
  const dealerVisibleValue = dealerHand.length > 0 ? calculateHandValue([dealerHand[0]]) : 0;
  const dealerFullValue = calculateHandValue(dealerHand);

  return (
    <div className="min-h-[calc(100vh-160px)] flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-4xl">
        <CardHeader className="text-center">
          <CardTitle className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600">
            Blackjack
          </CardTitle>
          <CardDescription className="text-lg text-muted-foreground">
            Try to get as close to 21 as possible without going over.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <div className="text-center text-xl font-semibold text-primary-foreground mb-4">
            {message}
          </div>

          {/* Dealer's Hand */}
          <div className="space-y-2">
            <h3 className="text-xl font-semibold">
              Dealer's Hand ({gameState === "gameOver" ? dealerFullValue : dealerVisibleValue})
            </h3>
            <div className="flex gap-2 justify-center">
              {dealerHand.map((card, index) => (
                <CardDisplay key={index} card={card} hidden={gameState !== "gameOver" && index === 1} />
              ))}
            </div>
          </div>

          <Separator />

          {/* Player's Hand */}
          <div className="space-y-2">
            <h3 className="text-xl font-semibold">Your Hand ({playerValue})</h3>
            <div className="flex gap-2 justify-center">
              {playerHand.map((card, index) => (
                <CardDisplay key={index} card={card} />
              ))}
            </div>
          </div>

          {/* Game Controls */}
          <div className="flex flex-col md:flex-row gap-4 justify-center items-center mt-4">
            <div className="grid gap-2 w-full md:w-auto">
              <Label htmlFor="bet-amount">Bet Amount ($FUN)</Label>
              <Input
                id="bet-amount"
                type="number"
                value={betAmount}
                onChange={(e) => setBetAmount(parseFloat(e.target.value) || 0)}
                min="1"
                step="1"
                className="text-lg text-center"
                disabled={gameState !== "betting"}
              />
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              {gameState === "betting" && (
                <Button onClick={dealInitialCards} className="flex-1 text-lg py-6" disabled={!user}>
                  Deal
                </Button>
              )}
              {gameState === "playerTurn" && (
                <>
                  <Button onClick={hit} className="flex-1 text-lg py-6">
                    <Hand className="mr-2 h-5 w-5" /> Hit
                  </Button>
                  <Button onClick={stand} className="flex-1 text-lg py-6" variant="secondary">
                    <XCircle className="mr-2 h-5 w-5" /> Stand
                  </Button>
                </>
              )}
              {gameState === "gameOver" && (
                <Button onClick={initializeGame} className="flex-1 text-lg py-6">
                  Play Again
                </Button>
              )}
            </div>
          </div>
          {!user && <p className="text-center text-sm text-red-500">Login to play</p>}

          <Separator />

          {/* Recent Games History */}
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
                      result.outcome === "win"
                        ? "text-green-500"
                        : result.outcome === "lose"
                        ? "text-red-500"
                        : "text-blue-500"
                    }`}
                  >
                    <span>
                      {result.timestamp} - Bet: {result.betAmount.toLocaleString()} $FUN
                    </span>
                    <span className="font-bold flex items-center gap-1">
                      {result.outcome === "win" ? `+${result.payout.toLocaleString()}` : result.outcome === "lose" ? `-${result.betAmount.toLocaleString()}` : "Push"} $FUN
                    </span>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
};

export default BlackjackGame;