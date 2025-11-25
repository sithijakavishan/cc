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
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay"; // Import the new component

interface GameCard {
  suit: string;
  rank: string;
  value: number;
}

interface GameResult {
  betAmount: number;
  betOn: "player" | "banker" | "tie";
  outcome: "win" | "lose" | "push"; // 'push' for tie bet win or main bet tie
  payout: number;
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

const CardDisplay = ({ card, hidden = false }: { card: GameCard; hidden?: boolean }) => (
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

const BaccaratGame = () => {
  const { user, updateBalance } = useAuth();
  const [deck, setDeck] = useState<GameCard[]>([]);
  const [playerHand, setPlayerHand] = useState<GameCard[]>([]);
  const [bankerHand, setBankerHand] = useState<GameCard[]>([]);
  const [betAmount, setBetAmount] = useState<number>(10);
  const [betOn, setBetOn] = useState<"player" | "banker" | "tie">("player");
  const [gameState, setGameState] = useState<"betting" | "dealing" | "gameOver">("betting");
  const [message, setMessage] = useState<string>("");
  const [gameResults, setGameResults] = useState<GameResult[]>([]);

  // State for GameOutcomeDisplay
  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0);
  const [lastGameMessage, setLastGameMessage] = useState<string>("");
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false); // New state for outcome display

  const initializeGame = useCallback(() => {
    setDeck(createDeck());
    setPlayerHand([]);
    setBankerHand([]);
    setGameState("betting");
    setMessage("Place your bet!");
    setLastGameOutcome(null); // Reset outcome display
    setLastGameMessage("");
    setShowOutcomeDisplay(false); // Reset outcome display visibility
  }, []);

  useEffect(() => {
    initializeGame();
  }, [initializeGame]);

  const dealCards = () => {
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

    updateBalance(-betAmount); // Deduct bet immediately
    setGameState("dealing");
    setMessage("Dealing cards...");

    const newDeck = [...deck];
    const newPlayerHand: GameCard[] = [];
    const newBankerHand: GameCard[] = [];

    // Deal initial two cards to Player and Banker
    newPlayerHand.push(newDeck.pop()!);
    newBankerHand.push(newDeck.pop()!);
    newPlayerHand.push(newDeck.pop()!);
    newBankerHand.push(newDeck.pop()!);

    setPlayerHand(newPlayerHand);
    setBankerHand(newBankerHand);
    setDeck(newDeck);

    setTimeout(() => resolveGame(newPlayerHand, newBankerHand, newDeck), 2000);
  };

  const resolveGame = useCallback((pHand: GameCard[], bHand: GameCard[], currentDeck: GameCard[]) => {
    let finalPlayerHand = [...pHand];
    let finalBankerHand = [...bHand];
    let deckAfterDraws = [...currentDeck];

    const playerInitialValue = calculateBaccaratHandValue(finalPlayerHand);
    const bankerInitialValue = calculateBaccaratHandValue(finalBankerHand);

    // Check for naturals
    if (playerInitialValue >= 8 || bankerInitialValue >= 8) {
      // Naturals, no more cards drawn
    } else {
      // Player's third card rule
      let playerDrewThird = false;
      if (playerInitialValue <= 5) {
        finalPlayerHand.push(deckAfterDraws.pop()!);
        playerDrewThird = true;
      }
      
      // Banker's third card rule (simplified for simulation)
      const playerThirdCardValue = playerDrewThird ? finalPlayerHand[2].value : -1; // -1 if player didn't draw
      const bankerCurrentValue = calculateBaccaratHandValue(finalBankerHand);

      if (bankerCurrentValue <= 2) {
        finalBankerHand.push(deckAfterDraws.pop()!);
      } else if (bankerCurrentValue === 3 && playerThirdCardValue !== 8) {
        finalBankerHand.push(deckAfterDraws.pop()!);
      } else if (bankerCurrentValue === 4 && [2, 3, 4, 5, 6, 7].includes(playerThirdCardValue)) {
        finalBankerHand.push(deckAfterDraws.pop()!);
      } else if (bankerCurrentValue === 5 && [4, 5, 6, 7].includes(playerThirdCardValue)) {
        finalBankerHand.push(deckAfterDraws.pop()!);
      } else if (bankerCurrentValue === 6 && [6, 7].includes(playerThirdCardValue)) {
        finalBankerHand.push(deckAfterDraws.pop()!);
      }
    }

    setPlayerHand(finalPlayerHand);
    setBankerHand(finalBankerHand);
    setDeck(deckAfterDraws);

    setTimeout(() => determineWinner(finalPlayerHand, finalBankerHand), 1500);
  }, []);

  const determineWinner = useCallback((pHand: GameCard[], bHand: GameCard[]) => {
    const playerFinalValue = calculateBaccaratHandValue(pHand);
    const bankerFinalValue = calculateBaccaratHandValue(bHand);

    let outcome: "win" | "lose" | "push" = "lose";
    let payout = 0;
    let messageText = "";
    let netPayout = 0;

    if (playerFinalValue === bankerFinalValue) {
      messageText = "It's a Tie!";
      if (betOn === "tie") {
        outcome = "win";
        payout = betAmount * 9; // Tie bet typically pays 8:1 or 9:1
        netPayout = payout - betAmount;
        toast.success(`You bet on Tie and WON ${payout.toLocaleString()} $FUN!`);
      } else {
        outcome = "push"; // Main bet is returned
        payout = betAmount;
        netPayout = 0;
        toast.info(`It's a Tie! Your bet is returned.`);
      }
    } else if (playerFinalValue > bankerFinalValue) {
      messageText = "Player Wins!";
      if (betOn === "player") {
        outcome = "win";
        payout = betAmount * 2; // Player bet pays 1:1
        netPayout = payout - betAmount;
        toast.success(`You bet on Player and WON ${payout.toLocaleString()} $FUN!`);
      } else {
        netPayout = -betAmount;
        toast.error(`You bet on ${betOn.charAt(0).toUpperCase() + betOn.slice(1)} and LOST ${betAmount.toLocaleString()} $FUN.`);
      }
    } else { // bankerFinalValue > playerFinalValue
      messageText = "Banker Wins!";
      if (betOn === "banker") {
        outcome = "win";
        payout = betAmount * 1.95; // Banker bet pays 1:1 minus 5% commission (simulated)
        netPayout = payout - betAmount;
        toast.success(`You bet on Banker and WON ${payout.toLocaleString()} $FUN!`);
      } else {
        netPayout = -betAmount;
        toast.error(`You bet on ${betOn.charAt(0).toUpperCase() + betOn.slice(1)} and LOST ${betAmount.toLocaleString()} $FUN.`);
      }
    }

    updateBalance(netPayout); // Adjust balance based on outcome
    setMessage(messageText);
    setGameState("gameOver");

    const newResult: GameResult = {
      betAmount,
      betOn,
      outcome,
      payout: netPayout,
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10)); // Keep last 10 results

    // Set states for GameOutcomeDisplay
    setLastGameOutcome(outcome);
    setLastGamePayout(netPayout);
    setLastGameBetAmount(betAmount);
    setLastGameMessage(messageText);

    // Show outcome display after a delay
    setTimeout(() => {
      setShowOutcomeDisplay(true);
    }, 1500); // 1.5 second delay
  }, [betAmount, betOn, updateBalance]);

  const playerValue = calculateBaccaratHandValue(playerHand);
  const bankerValue = calculateBaccaratHandValue(bankerHand);

  return (
    <div className="min-h-[calc(100vh-160px)] flex flex-col items-center justify-center p-4">
      <Card className="w-full max-w-4xl">
        <CardHeader className="text-center">
          <CardTitle className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-purple-600">
            Baccarat
          </CardTitle>
          <CardDescription className="text-lg text-muted-foreground">
            Bet on Player, Banker, or Tie. Closest to 9 wins!
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6">
          <div className="text-center text-xl font-semibold text-primary-foreground mb-4">
            {message}
          </div>

          {/* Banker's Hand */}
          <div className="space-y-2">
            <h3 className="text-xl font-semibold">Banker's Hand ({bankerValue})</h3>
            <div className="flex gap-2 justify-center">
              {bankerHand.map((card, index) => (
                <CardDisplay key={index} card={card} />
              ))}
            </div>
          </div>

          <Separator />

          {/* Player's Hand */}
          <div className="space-y-2">
            <h3 className="text-xl font-semibold">Player's Hand ({playerValue})</h3>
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
              <Button
                variant={betOn === "player" ? "default" : "outline"}
                onClick={() => setBetOn("player")}
                disabled={gameState !== "betting"}
              >
                Bet Player (1:1)
              </Button>
              <Button
                variant={betOn === "banker" ? "default" : "outline"}
                onClick={() => setBetOn("banker")}
                disabled={gameState !== "betting"}
              >
                Bet Banker (0.95:1)
              </Button>
              <Button
                variant={betOn === "tie" ? "default" : "outline"}
                onClick={() => setBetOn("tie")}
                disabled={gameState !== "betting"}
              >
                Bet Tie (8:1)
              </Button>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              {gameState === "betting" && (
                <Button onClick={dealCards} className="flex-1 text-lg py-6" disabled={!user}>
                  Deal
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
                      {result.timestamp} - Bet on {result.betOn}: {result.betAmount.toLocaleString()} $FUN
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

export default BaccaratGame;