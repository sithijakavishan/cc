"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { History, Crown, XCircle, Hand, Info, Gem, Undo2, RefreshCcw, ChevronRight } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"; // Import Tabs components

interface GameCard {
  suit: string;
  rank: string;
  value: number;
}

interface GameResult {
  betAmount: number;
  betOn: "player" | "banker" | "tie";
  outcome: "win" | "lose" | "push";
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
    [deck[i], deck[j]] = [deck[j], array[i]];
  }
  return deck;
};

const calculateBaccaratHandValue = (hand: GameCard[]): number => {
  const sum = hand.reduce((total, card) => total + card.value, 0);
  return sum % 10;
};

const CardDisplay = ({ card, hidden = false, className, style, rotation = 0 }: { card: GameCard; hidden?: boolean; className?: string; style?: React.CSSProperties; rotation?: number }) => (
  <div
    className={cn(
      "relative w-20 h-28 bg-white rounded-lg shadow-md flex flex-col items-center justify-center text-xl font-bold border-2 border-[hsl(var(--card-border-green))] transition-transform duration-300",
      hidden && "card-back-pattern",
      className
    )}
    style={{
      color: card.suit === "♥" || card.suit === "♦" ? "red" : "black",
      transform: `rotate(${rotation}deg)`,
      ...style
    }}
  >
    {!hidden ? (
      <>
        <span className="absolute top-1 left-1 text-lg">{card.rank}</span>
        <span className="absolute bottom-1 right-1 transform rotate-180 text-lg">{card.rank}</span>
        <span className="text-4xl">{card.suit}</span>
      </>
    ) : null}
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
  const [message, setMessage] = useState<string>("Place your bet!");
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [selectedChipValue, setSelectedChipValue] = useState<number>(100); // Default selected chip

  const [animatePlayerCardIndex, setAnimatePlayerCardIndex] = useState<number | null>(null);
  const [animateBankerCardIndex, setAnimateBankerCardIndex] = useState<number | null>(null);

  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0);
  const [lastGameMessage, setLastGameMessage] = useState<string>("");
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false);

  const chipValues = [1, 10, 100, 1000, 10000];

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
    setBetAmount(selectedChipValue); // Reset bet amount to selected chip value
  }, [selectedChipValue]);

  useEffect(() => {
    initializeGame();
  }, [initializeGame]);

  const handleChipSelect = (value: number) => {
    if (gameState === "betting") {
      setSelectedChipValue(value);
      setBetAmount(value);
    }
  };

  const handleBetAmountModifier = (modifier: "half" | "double") => {
    if (gameState !== "betting" || !user) return;
    setBetAmount(prev => {
      let newAmount = prev;
      if (modifier === "half") newAmount = Math.max(1, Math.floor(prev / 2));
      if (modifier === "double") newAmount = prev * 2;
      return parseFloat(newAmount.toFixed(2));
    });
  };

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

    if (deck.length < 10) {
      setDeck(createDeck());
      toast.info("Shuffling the deck!");
    }

    updateBalance(-betAmount); // Deduct bet immediately
    setLastGameBetAmount(betAmount); // Store the bet amount for outcome display
    setGameState("dealing");
    setMessage("Dealing cards...");

    const newDeck = [...deck];
    const newPlayerHand: GameCard[] = [];
    const newBankerHand: GameCard[] = [];

    setTimeout(() => {
        newPlayerHand.push(newDeck.pop()!);
        setPlayerHand([...newPlayerHand]);
        setAnimatePlayerCardIndex(0);
    }, 500);
    setTimeout(() => {
        newBankerHand.push(newDeck.pop()!);
        setBankerHand([...newBankerHand]);
        setAnimateBankerCardIndex(0);
    }, 1000);
    setTimeout(() => {
        newPlayerHand.push(newDeck.pop()!);
        setPlayerHand([...newPlayerHand]);
        setAnimatePlayerCardIndex(1);
    }, 1500);
    setTimeout(() => {
        newBankerHand.push(newDeck.pop()!);
        setBankerHand([...newBankerHand]);
        setAnimateBankerCardIndex(1);
        setDeck(newDeck);

        setTimeout(() => {
            setAnimatePlayerCardIndex(null);
            setAnimateBankerCardIndex(null);
            resolveGame(newPlayerHand, newBankerHand, newDeck);
        }, 500);
    }, 2000);
  };

  const resolveGame = useCallback((pHand: GameCard[], bHand: GameCard[], currentDeck: GameCard[]) => {
    let finalPlayerHand = [...pHand];
    let finalBankerHand = [...bHand];
    let deckAfterDraws = [...currentDeck];
    let playerDrewThird = false;

    const playerInitialValue = calculateBaccaratHandValue(finalPlayerHand);
    const bankerInitialValue = calculateBaccaratHandValue(finalBankerHand);

    let delay = 0;

    if (playerInitialValue >= 8 || bankerInitialValue >= 8) {
        setMessage("Checking for Naturals...");
        delay = 1000;
    } else {
        if (playerInitialValue <= 5) {
            setMessage("Player draws a third card...");
            delay += 1000;
            setTimeout(() => {
                finalPlayerHand.push(deckAfterDraws.pop()!);
                setPlayerHand([...finalPlayerHand]);
                setAnimatePlayerCardIndex(2);
            }, delay);
            playerDrewThird = true;
            delay += 500;
            setTimeout(() => setAnimatePlayerCardIndex(null), delay);
        }
        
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
            }, delay);
            delay += 500;
            setTimeout(() => setAnimateBankerCardIndex(null), delay);
        }
    }

    setDeck(deckAfterDraws);

    setTimeout(() => determineWinner(finalPlayerHand, finalBankerHand), delay + 1000);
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
        payout = lastGameBetAmount * 9;
        netPayout = payout - lastGameBetAmount;
        toast.success(`You bet on Tie and WON ${payout.toLocaleString()} $FUN!`);
      } else {
        outcome = "push";
        payout = lastGameBetAmount;
        netPayout = 0;
        toast.info(`It's a Tie! Your bet is returned.`);
      }
    } else if (playerFinalValue > bankerFinalValue) {
      messageText = "Player Wins!";
      if (betOn === "player") {
        outcome = "win";
        payout = lastGameBetAmount * 2;
        netPayout = payout - lastGameBetAmount;
        toast.success(`You bet on Player and WON ${payout.toLocaleString()} $FUN!`);
      } else {
        netPayout = -lastGameBetAmount;
        toast.error(`You bet on ${betOn.charAt(0).toUpperCase() + betOn.slice(1)} and LOST ${lastGameBetAmount.toLocaleString()} $FUN.`);
      }
    } else {
      messageText = "Banker Wins!";
      if (betOn === "banker") {
        outcome = "win";
        payout = lastGameBetAmount * 1.95;
        netPayout = payout - lastGameBetAmount;
        toast.success(`You bet on Banker and WON ${payout.toLocaleString()} $FUN!`);
      } else {
        netPayout = -lastGameBetAmount;
        toast.error(`You bet on ${betOn.charAt(0).toUpperCase() + betOn.slice(1)} and LOST ${lastGameBetAmount.toLocaleString()} $FUN.`);
      }
    }

    updateBalance(netPayout);
    setMessage(messageText);
    setGameState("gameOver");

    const newResult: GameResult = {
      betAmount: lastGameBetAmount,
      betOn,
      outcome,
      payout: netPayout,
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));

    setLastGameOutcome(outcome);
    setLastGamePayout(netPayout);
    setLastGameMessage(messageText);

    setTimeout(() => {
      setShowOutcomeDisplay(true);
    }, 1500);
  }, [betOn, updateBalance, lastGameBetAmount]);

  const playerValue = calculateBaccaratHandValue(playerHand);
  const bankerValue = calculateBaccaratHandValue(bankerHand);

  return (
    <div className="min-h-[calc(100vh-64px)] flex bg-background text-foreground">
      {/* Left Sidebar - Controls */}
      <Card className="w-72 bg-card border-r border-border flex flex-col p-4 shadow-lg">
        <CardHeader className="p-0 mb-4">
          <CardTitle className="text-2xl font-bold text-primary">Baccarat</CardTitle>
          <CardDescription className="text-muted-foreground">Place your bets!</CardDescription>
        </CardHeader>
        <CardContent className="flex-grow p-0 space-y-6">
          <Tabs defaultValue="manual" className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-secondary">
              <TabsTrigger value="manual">Manual</TabsTrigger>
              <TabsTrigger value="auto" disabled>Auto</TabsTrigger>
            </TabsList>
            <TabsContent value="manual" className="mt-4 space-y-4">
              <div className="space-y-2">
                <Label className="text-muted-foreground">Chip Value</Label>
                <div className="flex items-center justify-between gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-secondary">
                    <ChevronRight className="h-4 w-4 rotate-180" />
                  </Button>
                  <div className="flex gap-1 overflow-x-auto scrollbar-hide">
                    {chipValues.map((value) => (
                      <Button
                        key={value}
                        variant="outline"
                        className={cn(
                          "relative h-10 w-10 rounded-full flex items-center justify-center text-sm font-semibold border-2",
                          selectedChipValue === value ? "border-primary ring-2 ring-primary" : "border-gray-600",
                          `chip-${value}` // Custom class for chip color
                        )}
                        onClick={() => handleChipSelect(value)}
                        disabled={gameState !== "betting"}
                      >
                        <span className="text-white drop-shadow-sm">{value >= 1000 ? `${value / 1000}K` : value}</span>
                      </Button>
                    ))}
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-secondary">
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="total-bet" className="text-muted-foreground">Total Bet</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="total-bet"
                    type="number"
                    value={betAmount.toLocaleString()}
                    readOnly
                    className="text-lg text-center bg-input border-border text-foreground flex-grow"
                  />
                  <Button variant="outline" size="sm" className="bg-secondary hover:bg-secondary/80 text-secondary-foreground" onClick={() => handleBetAmountModifier("half")} disabled={gameState !== "betting"}>1/2</Button>
                  <Button variant="outline" size="sm" className="bg-secondary hover:bg-secondary/80 text-secondary-foreground" onClick={() => handleBetAmountModifier("double")} disabled={gameState !== "betting"}>2x</Button>
                </div>
              </div>

              <Button
                onClick={dealCards}
                className="w-full text-lg py-6 bg-primary hover:bg-primary/90 text-primary-foreground"
                disabled={!user || gameState !== "betting"}
              >
                Bet
              </Button>
              {!user && <p className="text-center text-sm text-destructive">Login to play</p>}
            </TabsContent>
          </Tabs>
        </CardContent>

        <div className="mt-auto pt-4 border-t border-border flex justify-between items-center text-sm text-muted-foreground">
          <div className="flex gap-2">
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-secondary">
              <Undo2 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-secondary">
              <RefreshCcw className="h-4 w-4" />
            </Button>
          </div>
          <span>Fairness</span>
        </div>
      </Card>

      {/* Right Main Game Area - Table */}
      <div className="flex-grow flex flex-col bg-background p-4">
        <div className="relative flex-grow bg-[#1a222c] rounded-lg shadow-inner flex flex-col items-center justify-between p-6 overflow-hidden">
          {/* DEBUG: Add a visible element */}
          <div className="w-40 h-40 bg-yellow-500 text-black flex items-center justify-center z-50">
            DEBUG TEXT
          </div>
          {/* Game Message */}
          <div className="absolute top-8 left-1/2 -translate-x-1/2 text-center text-2xl font-bold text-yellow-400 animate-fade-in z-30">
            {message}
          </div>

          {/* Banker Hand */}
          <div className="absolute top-24 left-1/2 -translate-x-1/2 flex flex-col items-center space-y-2 z-20">
            <h3 className="text-xl font-semibold text-gray-200">
              Banker ({bankerValue})
            </h3>
            <div className="flex justify-center -space-x-10"> {/* Overlap cards */}
              {bankerHand.map((card, index) => (
                <CardDisplay
                  key={index}
                  card={card}
                  rotation={index * 5 - 5} // Slight rotation for fanned effect
                  className={cn(animateBankerCardIndex === index && "animate-deal-dealer-card")}
                  style={{ animationDelay: animateBankerCardIndex === index ? "0s" : undefined }}
                />
              ))}
            </div>
          </div>

          {/* Player Hand */}
          <div className="absolute bottom-24 left-1/2 -translate-x-1/2 flex flex-col items-center space-y-2 z-20">
            <div className="flex justify-center -space-x-10"> {/* Overlap cards */}
              {playerHand.map((card, index) => (
                <CardDisplay
                  key={index}
                  card={card}
                  rotation={index * 5 - 5} // Slight rotation for fanned effect
                  className={cn(animatePlayerCardIndex === index && "animate-deal-player-card")}
                  style={{ animationDelay: animatePlayerCardIndex === index ? "0s" : undefined }}
                />
              ))}
            </div>
            <h3 className="text-xl font-semibold text-gray-200">Player Hand ({playerValue})</h3>
          </div>

          {/* Multiplier Display (Simulated) */}
          {gameState === "gameOver" && lastGameOutcome && (
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-green-700 border border-green-500 text-white px-6 py-3 rounded-md shadow-lg text-center z-40 animate-fade-in">
              <p className="text-3xl font-bold">
                {lastGameOutcome === "win" ? "2.00x" : "0.00x"}
              </p>
              <p className="text-sm text-green-200">
                {lastGamePayout >= 0 ? `+${lastGamePayout.toLocaleString()}` : lastGamePayout.toLocaleString()} $FUN
              </p>
            </div>
          )}

          {/* Betting Zones */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-4 w-full max-w-2xl justify-center z-10">
            <div
              className={cn(
                "flex flex-col items-center justify-center w-40 h-28 rounded-md border-2 cursor-pointer transition-all duration-200",
                betOn === "player" && gameState === "betting" ? "bg-blue-700 border-blue-500 shadow-lg scale-105" : "bg-blue-900/30 border-blue-800 hover:bg-blue-800/50",
                gameState !== "betting" && "opacity-70 cursor-not-allowed"
              )}
              onClick={() => gameState === "betting" && setBetOn("player")}
            >
              <span className="text-lg font-bold uppercase text-blue-200">Player</span>
              <span className="text-sm text-white mt-1">{betOn === "player" ? betAmount.toLocaleString() : "0"} $FUN</span>
            </div>
            <div
              className={cn(
                "flex flex-col items-center justify-center w-40 h-28 rounded-md border-2 cursor-pointer transition-all duration-200",
                betOn === "tie" && gameState === "betting" ? "bg-green-700 border-green-500 shadow-lg scale-105" : "bg-green-900/30 border-green-800 hover:bg-green-800/50",
                gameState !== "betting" && "opacity-70 cursor-not-allowed"
              )}
              onClick={() => gameState === "betting" && setBetOn("tie")}
            >
              <span className="text-lg font-bold uppercase text-green-200">Tie</span>
              <span className="text-sm text-white mt-1">{betOn === "tie" ? betAmount.toLocaleString() : "0"} $FUN</span>
            </div>
            <div
              className={cn(
                "flex flex-col items-center justify-center w-40 h-28 rounded-md border-2 cursor-pointer transition-all duration-200",
                betOn === "banker" && gameState === "betting" ? "bg-red-700 border-red-500 shadow-lg scale-105" : "bg-red-900/30 border-red-800 hover:bg-red-800/50",
                gameState !== "betting" && "opacity-70 cursor-not-allowed"
              )}
              onClick={() => gameState === "betting" && setBetOn("banker")}
            >
              <span className="text-lg font-bold uppercase text-red-200">Banker</span>
              <span className="text-sm text-white mt-1">{betOn === "banker" ? betAmount.toLocaleString() : "0"} $FUN</span>
            </div>
          </div>

          {/* Deck (simulated) */}
          <div className="absolute top-1/2 right-8 -translate-y-1/2 flex flex-col items-center space-y-1 z-20">
              <div className="w-16 h-24 rounded-lg shadow-md border card-back-pattern">
              </div>
              <span className="text-sm text-gray-400">Deck ({deck.length})</span>
          </div>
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
  );
};

export default BaccaratGame;