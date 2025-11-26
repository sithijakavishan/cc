"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { History, Crown, XCircle, Hand, Info, Gem } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay";
import { invokeEdgeFunction } from "@/integrations/supabase/functions";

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

// CardDisplay remains client-side for rendering
const CardDisplay = ({ card, hidden = false, className, style }: { card: GameCard; hidden?: boolean; className?: string; style?: React.CSSProperties }) => (
  <div
    className={cn(
      "relative w-16 h-24 md:w-20 md:h-28 lg:w-24 lg:h-32 bg-white rounded-lg shadow-md flex flex-col items-center justify-center text-lg md:text-xl lg:text-2xl font-bold border border-gray-300",
      hidden && "bg-blue-800 text-blue-800 border-blue-900",
      className
    )}
    style={{
      color: card.suit === "♥" || card.suit === "♦" ? "red" : "black",
      ...style
    }}
  >
    {!hidden ? (
      <>
        <span className="absolute top-1 left-1">{card.rank}</span>
        <span className="absolute bottom-1 right-1 transform rotate-180">{card.rank}</span>
        <span className="text-3xl md:text-4xl lg:text-5xl">{card.suit}</span>
      </>
    ) : (
      <span className="text-white text-4xl font-serif italic">FUN</span>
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

  const [animatePlayerCardIndex, setAnimatePlayerCardIndex] = useState<number | null>(null);
  const [animateBankerCardIndex, setAnimateBankerCardIndex] = useState<number | null>(null);

  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0);
  const [lastGameMessage, setLastGameMessage] = useState<string>("");
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false);
  const [globalHouseEdge, setGlobalHouseEdge] = useState<number>(2);

  const calculateBaccaratHandValueClient = (hand: GameCard[]): number => {
    const sum = hand.reduce((total, card) => total + card.value, 0);
    return sum % 10;
  };

  const initializeGame = useCallback(() => {
    setDeck([]);
    setPlayerHand([]);
    setBankerHand([]);
    setGameState("betting");
    setMessage("Place your bet!");
    setAnimatePlayerCardIndex(null);
    setAnimateBankerCardIndex(null);
    setLastGameOutcome(null);
    setLastGameMessage("");
    setShowOutcomeDisplay(false);
    setLastGameBetAmount(0);
  }, []);

  useEffect(() => {
    initializeGame();
  }, [initializeGame]);

  const processServerResponse = useCallback((response: any, initialBet: number, initialBetOn: "player" | "banker" | "tie") => {
    if (response.error) {
      toast.error(response.error.message || "An unknown error occurred.");
      setGameState("betting");
      if (initialBet > 0) updateBalance(initialBet); // Refund bet on server error
      return;
    }

    const { playerHand: newPlayerHand, bankerHand: newBankerHand, deck: newDeck, gameState: newGameState, message: newMessage, balanceChange, outcome, payout, globalHouseEdge: serverHouseEdge } = response.data;

    setPlayerHand(newPlayerHand);
    setBankerHand(newBankerHand);
    setDeck(newDeck);
    setGameState(newGameState);
    setMessage(newMessage);
    setGlobalHouseEdge(serverHouseEdge);

    if (newGameState === "gameOver") {
      updateBalance(balanceChange);
      const newResult: GameResult = {
        betAmount: initialBet,
        betOn: initialBetOn,
        outcome: outcome,
        payout: balanceChange,
        timestamp: new Date().toLocaleTimeString(),
      };
      setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));

      setLastGameOutcome(outcome);
      setLastGamePayout(balanceChange);
      setLastGameBetAmount(initialBet);
      setLastGameMessage(newMessage);
      setTimeout(() => {
        setShowOutcomeDisplay(true);
      }, 1500);
    }
  }, [updateBalance]);

  const dealCards = async () => {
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

    updateBalance(-betAmount);
    setLastGameBetAmount(betAmount);

    setGameState("dealing");
    setMessage("Dealing cards...");

    const { data, error } = await invokeEdgeFunction<{
      playerHand: GameCard[];
      bankerHand: GameCard[];
      deck: GameCard[];
      gameState: "betting" | "dealing" | "gameOver";
      message: string;
      balanceChange: number;
      outcome: "win" | "lose" | "push";
      payout: number;
      globalHouseEdge: number;
    }>({
      name: "baccarat-game",
      body: { action: "deal", betAmount, betOn, currentDeck: deck },
    });

    if (error) {
      toast.error(error.message || "Failed to deal cards.");
      setGameState("betting");
      updateBalance(betAmount); // Refund bet on server error
      return;
    }

    // Animate cards based on the server's initial deal and potential third cards
    setPlayerHand([]);
    setBankerHand([]);
    setAnimatePlayerCardIndex(null);
    setAnimateBankerCardIndex(null);

    let animationDelay = 0;

    // Initial 2 cards for Player and Banker
    setTimeout(() => { setPlayerHand([data.playerHand[0]]); setAnimatePlayerCardIndex(0); }, animationDelay += 500);
    setTimeout(() => { setBankerHand([data.bankerHand[0]]); setAnimateBankerCardIndex(0); }, animationDelay += 500);
    setTimeout(() => { setPlayerHand([data.playerHand[0], data.playerHand[1]]); setAnimatePlayerCardIndex(1); }, animationDelay += 500);
    setTimeout(() => { setBankerHand([data.bankerHand[0], data.bankerHand[1]]); setAnimateBankerCardIndex(1); }, animationDelay += 500);

    // Third card for Player if dealt
    if (data.playerHand.length > 2) {
      setTimeout(() => { setPlayerHand(data.playerHand); setAnimatePlayerCardIndex(2); }, animationDelay += 1000);
    }
    // Third card for Banker if dealt
    if (data.bankerHand.length > 2) {
      setTimeout(() => { setBankerHand(data.bankerHand); setAnimateBankerCardIndex(2); }, animationDelay += 1000);
    }

    setTimeout(() => {
      setAnimatePlayerCardIndex(null);
      setAnimateBankerCardIndex(null);
      setDeck(data.deck);
      processServerResponse({ data }, betAmount, betOn);
    }, animationDelay + 500);
  };

  const playerValue = calculateBaccaratHandValueClient(playerHand);
  const bankerValue = calculateBaccaratHandValueClient(bankerHand);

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
          <div className="relative w-full flex-grow max-h-[60vh] min-h-[300px] bg-gradient-to-br from-green-800 to-green-950 rounded-lg shadow-inner flex flex-col justify-between items-center p-4 border border-green-700">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-3/4 h-3/4 border-2 border-green-600 rounded-full opacity-30"></div>
            </div>

            <div className="flex flex-col items-center space-y-2 z-10">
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

            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-2xl font-bold text-yellow-400 animate-fade-in z-20">
              {message}
            </div>

            <div className="flex flex-col items-center space-y-2 z-10">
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

            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-center space-y-1">
                <div className="w-16 h-24 md:w-20 md:h-28 lg:w-24 lg:h-32 bg-blue-800 rounded-lg shadow-md border border-blue-900 flex items-center justify-center text-white text-xl font-serif italic">
                    FUN
                </div>
                <span className="text-sm text-gray-400">Deck ({deck.length})</span>
            </div>
          </div>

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
            <div className="flex gap-2 w-full md:w-auto mt-4 md:mt-0">
              <Button
                variant={betOn === "player" ? "default" : "outline"}
                className={cn("flex-1 text-lg py-6", betOn === "player" ? "bg-blue-600 hover:bg-blue-700 text-white" : "bg-gray-600 hover:bg-gray-500 text-white")}
                onClick={() => { setBetOn("player"); }}
                disabled={gameState !== "betting"}
              >
                Player (1:1)
              </Button>
              <Button
                variant={betOn === "banker" ? "default" : "outline"}
                className={cn("flex-1 text-lg py-6", betOn === "banker" ? "bg-red-600 hover:bg-red-700 text-white" : "bg-gray-600 hover:bg-gray-500 text-white")}
                onClick={() => { setBetOn("banker"); }}
                disabled={gameState !== "betting"}
              >
                Banker (0.95:1)
              </Button>
              <Button
                variant={betOn === "tie" ? "default" : "outline"}
                className={cn("flex-1 text-lg py-6", betOn === "tie" ? "bg-green-600 hover:bg-green-700 text-white" : "bg-gray-600 hover:bg-gray-500 text-white")}
                onClick={() => { setBetOn("tie"); }}
                disabled={gameState !== "betting"}
              >
                Tie (8:1)
              </Button>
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