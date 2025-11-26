"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/Auth/AuthContext"; // Corrected import path
import { toast } from "sonner";
import { History, Crown, XCircle, Hand, Info, Gem } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
// Removed: import { useSound } from "@/context/SoundContext";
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

// Define CardDisplay outside the BaccaratGame component
const CardDisplay = ({ card, hidden = false, className, style }: { card: GameCard; hidden?: boolean; className?: string; style?: React.CSSProperties }) => (
  <div
    className={cn(
      "relative w-16 h-24 md:w-20 md:h-28 lg:w-24 lg:h-32 bg-white rounded-lg shadow-md flex flex-col items-center justify-center text-lg md:text-xl lg:text-2xl font-bold border border-gray-300",
      hidden && "card-back-pattern", // Use the new pattern class
      className
    )}
    style={{
      color: card.suit === "♥" || card.suit === "♦" ? "red" : "black",
      ...style // Apply passed style
    }}
  >
    {!hidden ? (
      <>
        <span className="absolute top-1 left-1">{card.rank}</span>
        <span className="absolute bottom-1 right-1 transform rotate-180">{card.rank}</span>
        <span className="text-3xl md:text-4xl lg:text-5xl">{card.suit}</span>
      </>
    ) : (
      // Removed the "FUN" text for hidden cards
      null
    )}
  </div>
);

const BaccaratGame = () => {
  const { user, updateBalance } = useAuth();
  // Removed: const { play } = useSound();
  const [deck, setDeck] = useState<GameCard[]>([]);
  const [playerHand, setPlayerHand] = useState<GameCard[]>([]);
  const [bankerHand, setBankerHand] = useState<GameCard[]>([]);
  const [betAmount, setBetAmount] = useState<number>(10);
  const [betOn, setBetOn] = useState<"player" | "banker" | "tie">("player");
  const [gameState, setGameState] = useState<"betting" | "dealing" | "gameOver">("betting");
  const [message, setMessage] = useState<string>("");
  const [gameResults, setGameResults] = useState<GameResult[]>([]);

  // New state for animating individual cards
  const [animatePlayerCardIndex, setAnimatePlayerCardIndex] = useState<number | null>(null);
  const [animateBankerCardIndex, setAnimateBankerCardIndex] = useState<number | null>(null);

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
    setAnimatePlayerCardIndex(null);
    setAnimateBankerCardIndex(null);
    setLastGameOutcome(null); // Reset outcome display
    setLastGameMessage("");
    setShowOutcomeDisplay(false); // Reset outcome display visibility
    // Removed: play("shuffle"); // Play sound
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
      // Removed: play("shuffle"); // Play sound
    }

    updateBalance(-betAmount); // Deduct bet immediately
    // Removed: play("chip"); // Sound for placing bet

    setGameState("dealing");
    setMessage("Dealing cards...");

    const newDeck = [...deck];
    const newPlayerHand: GameCard[] = [];
    const newBankerHand: GameCard[] = [];

    // Deal initial two cards to Player and Banker with animations
    setTimeout(() => {
        newPlayerHand.push(newDeck.pop()!);
        setPlayerHand([...newPlayerHand]);
        setAnimatePlayerCardIndex(0);
        // Removed: play("deal"); // Play sound
    }, 500);
    setTimeout(() => {
        newBankerHand.push(newDeck.pop()!);
        setBankerHand([...newBankerHand]);
        setAnimateBankerCardIndex(0);
        // Removed: play("deal"); // Play sound
    }, 1000);
    setTimeout(() => {
        newPlayerHand.push(newDeck.pop()!);
        setPlayerHand([...newPlayerHand]);
        setAnimatePlayerCardIndex(1);
        // Removed: play("deal"); // Play sound
    }, 1500);
    setTimeout(() => {
        newBankerHand.push(newDeck.pop()!);
        setBankerHand([...newBankerHand]);
        setAnimateBankerCardIndex(1);
        setDeck(newDeck);
        // Removed: play("deal"); // Play sound

        // Reset animation indices after initial deal
        setTimeout(() => {
            setAnimatePlayerCardIndex(null);
            setAnimateBankerCardIndex(null);
            // Proceed to resolve game after initial deal animations
            resolveGame(newPlayerHand, newBankerHand, newDeck);
        }, 500);
    }, 2000);
  };

  const resolveGame = useCallback((pHand: GameCard[], bHand: GameCard[], currentDeck: GameCard[]) => {
    let finalPlayerHand = [...pHand];
    let finalBankerHand = [...bHand];
    let deckAfterDraws = [...currentDeck];
    let playerDrewThird = false;
    let bankerDrewThird = false;

    const playerInitialValue = calculateBaccaratHandValue(finalPlayerHand);
    const bankerInitialValue = calculateBaccaratHandValue(finalBankerHand);

    let delay = 0; // Cumulative delay for animations

    // Check for naturals
    if (playerInitialValue >= 8 || bankerInitialValue >= 8) {
        setMessage("Checking for Naturals...");
        delay = 1000;
    } else {
        // Player's third card rule
        if (playerInitialValue <= 5) {
            setMessage("Player draws a third card...");
            delay += 1000;
            setTimeout(() => {
                finalPlayerHand.push(deckAfterDraws.pop()!);
                setPlayerHand([...finalPlayerHand]);
                setAnimatePlayerCardIndex(2);
                // Removed: play("deal"); // Play sound
            }, delay);
            playerDrewThird = true;
            delay += 500; // Animation duration
            setTimeout(() => setAnimatePlayerCardIndex(null), delay);
        }
        
        // Banker's third card rule
        const playerThirdCardValue = playerDrewThird ? finalPlayerHand[2].value : -1;
        const bankerCurrentValue = calculateBaccaratHandValue(finalBankerHand);

        if (
            (bankerCurrentValue <= 2) ||
            (bankerCurrentValue === 3 && playerThirdCardValue !== 8) ||
            (bankerCurrentValue === 4 && [2, 3, 4, 5, 6, 7].includes(playerThirdCardValue)) ||
            (bankerCurrentValue === 5 && [4, 5, 6, 7].includes(playerThirdCardValue)) ||
            (bankerCurrentValue === 6 && [6, 7].includes(playerThirdCardValue))
        ) {
            setMessage("Banker draws a third card...");
            delay += 1000;
            setTimeout(() => {
                finalBankerHand.push(deckAfterDraws.pop()!);
                setBankerHand([...finalBankerHand]);
                setAnimateBankerCardIndex(2);
                // Removed: play("deal"); // Play sound
            }, delay);
            bankerDrewThird = true;
            delay += 500; // Animation duration
            setTimeout(() => setAnimateBankerCardIndex(null), delay);
        }
    }

    setDeck(deckAfterDraws); // Update deck after all draws

    // After all potential draws and animations, determine the winner
    setTimeout(() => determineWinner(finalPlayerHand, finalBankerHand), delay + 1000); // Add a final delay before determining winner
  }, [betAmount, betOn, updateBalance]);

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
        // Removed: play("win"); // Play sound
      } else {
        outcome = "push"; // Main bet is returned
        payout = betAmount;
        netPayout = 0;
        toast.info(`It's a Tie! Your bet is returned.`);
        // Removed: play("stand"); // Neutral sound for push
      }
    } else if (playerFinalValue > bankerFinalValue) {
      messageText = "Player Wins!";
      if (betOn === "player") {
        outcome = "win";
        payout = betAmount * 2; // Player bet pays 1:1
        netPayout = payout - betAmount;
        toast.success(`You bet on Player and WON ${payout.toLocaleString()} $FUN!`);
        // Removed: play("win"); // Play sound
      } else {
        netPayout = -betAmount;
        toast.error(`You bet on ${betOn.charAt(0).toUpperCase() + betOn.slice(1)} and LOST ${betAmount.toLocaleString()} $FUN.`);
        // Removed: play("lose"); // Play sound
      }
    } else { // bankerFinalValue > playerFinalValue
      messageText = "Banker Wins!";
      if (betOn === "banker") {
        outcome = "win";
        payout = betAmount * 1.95; // Banker bet pays 1:1 minus 5% commission (simulated)
        netPayout = payout - betAmount;
        toast.success(`You bet on Banker and WON ${payout.toLocaleString()} $FUN!`);
        // Removed: play("win"); // Play sound
      } else {
        netPayout = -betAmount;
        toast.error(`You bet on ${betOn.charAt(0).toUpperCase() + betOn.slice(1)} and LOST ${betAmount.toLocaleString()} $FUN.`);
        // Removed: play("lose"); // Play sound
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
    <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center p-4 bg-gray-900 text-white">
      <Card className="w-full max-w-5xl bg-gray-800 border-gray-700 shadow-2xl">
        <CardHeader className="text-center bg-gray-700 rounded-t-lg p-4 flex flex-row justify-between items-center">
          <div className="flex items-center gap-2 text-lg text-muted-foreground">
            <Info className="h-5 w-5" /> Baccarat
          </div>
          <CardTitle className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-purple-600">
            Baccarat
          </CardTitle>
          <div className="flex items-center gap-2 text-green-400 text-lg">
            <Gem className="h-5 w-5" /> High Stakes
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-6 p-6 h-full">
          {/* Redesigned Baccarat Table */}
          <div className="relative w-full flex-grow max-h-[60vh] min-h-[300px] bg-gradient-to-br from-green-800 to-green-950 rounded-lg shadow-inner flex flex-col justify-between items-center p-4 border border-green-700">
            {/* Table Felt Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-green-800 to-green-950 rounded-lg"></div>

            {/* Betting Zones */}
            <div className="absolute inset-0 flex flex-col justify-around items-center p-4 z-10">
              {/* Banker Zone */}
              <Button
                variant="ghost"
                className={cn(
                  "w-3/5 h-1/4 rounded-lg border-2 text-xl font-bold uppercase transition-all duration-200",
                  "flex items-center justify-center",
                  betOn === "banker" && gameState === "betting" ? "bg-red-700 border-red-500 text-white shadow-lg scale-105" : "bg-red-900/30 border-red-800 text-red-200 hover:bg-red-800/50",
                  gameState !== "betting" && "opacity-70 cursor-not-allowed"
                )}
                onClick={() => setBetOn("banker")}
                disabled={gameState !== "betting"}
              >
                Banker
              </Button>

              {/* Tie Zone */}
              <Button
                variant="ghost"
                className={cn(
                  "w-1/2 h-1/6 rounded-lg border-2 text-lg font-bold uppercase transition-all duration-200",
                  "flex items-center justify-center",
                  betOn === "tie" && gameState === "betting" ? "bg-green-700 border-green-500 text-white shadow-lg scale-105" : "bg-green-900/30 border-green-800 text-green-200 hover:bg-green-800/50",
                  gameState !== "betting" && "opacity-70 cursor-not-allowed"
                )}
                onClick={() => setBetOn("tie")}
                disabled={gameState !== "betting"}
              >
                Tie
              </Button>

              {/* Player Zone */}
              <Button
                variant="ghost"
                className={cn(
                  "w-3/5 h-1/4 rounded-lg border-2 text-xl font-bold uppercase transition-all duration-200",
                  "flex items-center justify-center",
                  betOn === "player" && gameState === "betting" ? "bg-blue-700 border-blue-500 text-white shadow-lg scale-105" : "bg-blue-900/30 border-blue-800 text-blue-200 hover:bg-blue-800/50",
                  gameState !== "betting" && "opacity-70 cursor-not-allowed"
                )}
                onClick={() => setBetOn("player")}
                disabled={gameState !== "betting"}
              >
                Player
              </Button>
            </div>

            {/* Dealer's Hand */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 flex flex-col items-center space-y-2 z-20">
              <h3 className="text-xl font-semibold text-gray-200">
                Banker ({bankerValue})
              </h3>
              <div className="flex gap-2 justify-center">
                {bankerHand.map((card, index) => (
                  <CardDisplay
                    key={index}
                    card={card}
                    className={cn(animateBankerCardIndex === index && "animate-deal-dealer-card")}
                    style={{ animationDelay: animateBankerCardIndex === index ? "0s" : undefined }}
                  />
                ))}
              </div>
            </div>

            {/* Player's Hand */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center space-y-2 z-20">
              <div className="flex gap-2 justify-center">
                {playerHand.map((card, index) => (
                  <CardDisplay
                    key={index}
                    card={card}
                    className={cn(animatePlayerCardIndex === index && "animate-deal-player-card")}
                    style={{ animationDelay: animatePlayerCardIndex === index ? "0s" : undefined }}
                  />
                ))}
              </div>
              <h3 className="text-xl font-semibold text-gray-200">Player Hand ({playerValue})</h3>
            </div>

            {/* Game Message */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-2xl font-bold text-yellow-400 animate-fade-in z-30">
              {message}
            </div>

            {/* Deck (simulated) */}
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-center space-y-1 z-20">
                <div className="w-16 h-24 md:w-20 md:h-28 lg:w-24 lg:h-32 rounded-lg shadow-md border card-back-pattern">
                </div>
                <span className="text-sm text-gray-400">Deck ({deck.length})</span>
            </div>
          </div>

          {/* Game Controls (Bet Amount and Deal Button) */}
          <div className="flex flex-col md:flex-row gap-4 justify-center items-center mt-4 bg-gray-700 p-4 rounded-lg">
            <div className="grid gap-2 w-full md:w-auto">
              <Label htmlFor="bet-amount" className="text-gray-300">Bet Amount ($FUN)</Label>
              <Input
                id="bet-amount"
                type="number"
                value={betAmount}
                onChange={(e) => setBetAmount(parseFloat(e.target.value) || 0)}
                min="1"
                step="1"
                className="text-lg text-center bg-gray-900 border-gray-600 text-white"
                disabled={gameState !== "betting"}
              />
              <div className="flex gap-2 mt-2">
                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => { setBetAmount(Math.max(1, Math.floor(betAmount / 2))); }} disabled={gameState !== "betting"}>1/2</Button>
                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => { setBetAmount(betAmount * 2); }} disabled={gameState !== "betting"}>2x</Button>
                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => { user && setBetAmount(user.balance); }} disabled={gameState !== "betting" || !user}>Max</Button>
              </div>
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              {gameState === "betting" && (
                <Button onClick={() => { dealCards(); }} className="flex-1 text-lg py-6 bg-purple-600 hover:bg-purple-700 text-white" disabled={!user}>
                  Deal
                </Button>
              )}
            </div>
          </div>
          {!user && <p className="text-center text-sm text-red-500">Login to play</p>}

          <Separator className="bg-gray-600" />

          {/* Recent Games History */}
          <h3 className="text-xl font-semibold flex items-center gap-2 text-gray-200">
            <History className="h-5 w-5" /> Recent Games
          </h3>
          <ScrollArea className="h-48 w-full rounded-md border border-gray-700 p-4 bg-gray-900">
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
                        : "text-blue-400"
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