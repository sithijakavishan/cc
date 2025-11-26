"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { History, Crown, XCircle, Hand, CheckCircle, Info } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay";
import { invokeEdgeFunction } from "@/integrations/supabase/functions"; // Import the new utility

interface GameCard {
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

// CardDisplay remains client-side for rendering
const CardDisplay = ({ card, hidden = false, className, style }: { card: GameCard; hidden?: boolean; className?: string; style?: React.CSSProperties }) => (
  <div
    className={cn(
      "relative w-14 h-20 md:w-16 md:h-24 lg:w-18 lg:h-26 bg-white rounded-lg shadow-md flex flex-col items-center justify-center text-sm md:text-base lg:text-lg font-bold border border-gray-300",
      hidden && "bg-gray-600 text-gray-600 border-gray-700",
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
        <span className="text-xl md:text-2xl lg:text-3xl">{card.suit}</span>
      </>
    ) : (
      <span className="text-white text-2xl font-serif italic">FUN</span>
    )}
  </div>
);

const BlackjackGame = () => {
  const { user, updateBalance } = useAuth();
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
  const [globalHouseEdge, setGlobalHouseEdge] = useState<number>(2); // Client-side display of house edge

  const playerValueRef = useRef(0);
  const dealerFullValueRef = useRef(0);

  const calculateHandValueClient = (hand: GameCard[]): number => {
    let value = hand.reduce((sum, card) => sum + card.value, 0);
    let aces = hand.filter(card => card.rank === "A").length;
  
    while (value > 21 && aces > 0) {
      value -= 10;
      aces--;
    }
    return value;
  };

  const initializeGame = useCallback(() => {
    setDeck([]);
    setPlayerHand([]);
    setDealerHand([]);
    setGameState("betting");
    setMessage("Place your bet!");
    setAnimatePlayerCardIndex(null);
    setAnimateDealerCardIndex(null);
    setLastGameOutcome(null);
    setLastGameMessage("");
    setShowOutcomeDisplay(false);
    setLastGameBetAmount(0);
  }, []);

  useEffect(() => {
    initializeGame();
  }, [initializeGame]);

  const processServerResponse = useCallback((response: any) => {
    if (response.error) {
      toast.error(response.error.message || "An unknown error occurred.");
      setGameState("betting"); // Reset to betting on error
      return;
    }

    const { playerHand: newPlayerHand, dealerHand: newDealerHand, deck: newDeck, gameState: newGameState, message: newMessage, balanceChange, outcome, payout, globalHouseEdge: serverHouseEdge } = response.data;

    setPlayerHand(newPlayerHand);
    setDealerHand(newDealerHand);
    setDeck(newDeck);
    setGameState(newGameState);
    setMessage(newMessage);
    setGlobalHouseEdge(serverHouseEdge);

    playerValueRef.current = calculateHandValueClient(newPlayerHand);
    dealerFullValueRef.current = calculateHandValueClient(newDealerHand);

    if (newGameState === "gameOver") {
      updateBalance(balanceChange);
      const newResult: GameResult = {
        betAmount: lastGameBetAmount,
        outcome: outcome,
        payout: balanceChange,
        timestamp: new Date().toLocaleTimeString(),
      };
      setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));

      setLastGameOutcome(outcome);
      setLastGamePayout(balanceChange);
      setLastGameMessage(newMessage);
      setTimeout(() => {
        setShowOutcomeDisplay(true);
      }, 1500);
    }
  }, [updateBalance, lastGameBetAmount]);

  const dealInitialCards = async () => {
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
      dealerHand: GameCard[];
      deck: GameCard[];
      gameState: "betting" | "dealing" | "playerTurn" | "dealerTurn" | "gameOver";
      message: string;
      balanceChange: number;
      outcome: "win" | "lose" | "push";
      payout: number;
      globalHouseEdge: number;
    }>({
      name: "blackjack-game",
      body: { action: "deal", betAmount },
    });

    if (error) {
      toast.error(error.message || "Failed to deal cards.");
      setGameState("betting");
      updateBalance(betAmount); // Refund bet on server error
      return;
    }

    // Animate cards based on the server's initial deal
    setPlayerHand([]);
    setDealerHand([]);
    setAnimatePlayerCardIndex(null);
    setAnimateDealerCardIndex(null);

    setTimeout(() => {
      setPlayerHand([data.playerHand[0]]);
      setAnimatePlayerCardIndex(0);
    }, 500);
    setTimeout(() => {
      setDealerHand([data.dealerHand[0]]);
      setAnimateDealerCardIndex(0);
    }, 1000);
    setTimeout(() => {
      setPlayerHand([data.playerHand[0], data.playerHand[1]]);
      setAnimatePlayerCardIndex(1);
    }, 1500);
    setTimeout(() => {
      setDealerHand([data.dealerHand[0], data.dealerHand[1]]);
      setAnimateDealerCardIndex(1);
      setDeck(data.deck);

      setTimeout(() => {
        setAnimatePlayerCardIndex(null);
        setAnimateDealerCardIndex(null);
        processServerResponse({ data });
      }, 500);
    }, 2000);
  };

  const hit = async () => {
    if (gameState !== "playerTurn") return;

    const { data, error } = await invokeEdgeFunction<{
      playerHand: GameCard[];
      dealerHand: GameCard[];
      deck: GameCard[];
      gameState: "betting" | "dealing" | "playerTurn" | "dealerTurn" | "gameOver";
      message: string;
      balanceChange: number;
      outcome: "win" | "lose" | "push";
      payout: number;
      globalHouseEdge: number;
    }>({
      name: "blackjack-game",
      body: { action: "hit", betAmount: lastGameBetAmount, playerHand, dealerHand, currentDeck: deck },
    });

    if (error) {
      toast.error(error.message || "Failed to hit.");
      return;
    }

    const oldPlayerHandLength = playerHand.length;
    setPlayerHand(data.playerHand);
    setDeck(data.deck);
    setAnimatePlayerCardIndex(oldPlayerHandLength); // Animate the new card

    setTimeout(() => {
      setAnimatePlayerCardIndex(null);
      processServerResponse({ data });
      if (data.gameState === "dealerTurn") {
        setTimeout(dealerTurn, 1000);
      }
    }, 500);
  };

  const stand = async () => {
    if (gameState !== "playerTurn") return;

    const { data, error } = await invokeEdgeFunction<{
      playerHand: GameCard[];
      dealerHand: GameCard[];
      deck: GameCard[];
      gameState: "betting" | "dealing" | "playerTurn" | "dealerTurn" | "gameOver";
      message: string;
      balanceChange: number;
      outcome: "win" | "lose" | "push";
      payout: number;
      globalHouseEdge: number;
    }>({
      name: "blackjack-game",
      body: { action: "stand", betAmount: lastGameBetAmount, playerHand, dealerHand, currentDeck: deck },
    });

    if (error) {
      toast.error(error.message || "Failed to stand.");
      return;
    }
    processServerResponse({ data });
    setTimeout(dealerTurn, 1000);
  };

  const dealerTurn = async () => {
    if (gameState !== "dealerTurn" && gameState !== "playerTurn") return; // Allow dealerTurn to be called after player's 21

    setMessage("Dealer's turn...");
    const { data, error } = await invokeEdgeFunction<{
      playerHand: GameCard[];
      dealerHand: GameCard[];
      deck: GameCard[];
      gameState: "betting" | "dealing" | "playerTurn" | "dealerTurn" | "gameOver";
      message: string;
      balanceChange: number;
      outcome: "win" | "lose" | "push";
      payout: number;
      globalHouseEdge: number;
    }>({
      name: "blackjack-game",
      body: { action: "dealerTurn", betAmount: lastGameBetAmount, playerHand, dealerHand, currentDeck: deck },
    });

    if (error) {
      toast.error(error.message || "Dealer turn failed.");
      return;
    }

    // Animate dealer's cards one by one if they hit
    const initialDealerHandLength = dealerHand.length;
    let currentDealerHand = [...dealerHand];
    let currentDeck = [...deck];
    let animationDelay = 0;

    // Reveal the second card first if it was hidden
    if (initialDealerHandLength > 1 && data.dealerHand.length >= 2) {
      setDealerHand([data.dealerHand[0], data.dealerHand[1]]);
      animationDelay += 1000; // Delay for revealing card
    }

    for (let i = initialDealerHandLength; i < data.dealerHand.length; i++) {
      setTimeout(() => {
        currentDealerHand.push(data.dealerHand[i]);
        setDealerHand([...currentDealerHand]);
        setAnimateDealerCardIndex(i);
      }, animationDelay);
      animationDelay += 500; // Delay for each new card animation
      setTimeout(() => setAnimateDealerCardIndex(null), animationDelay);
    }

    setTimeout(() => {
      setDeck(data.deck);
      processServerResponse({ data });
    }, animationDelay + 500); // Final delay before processing outcome
  };

  const dealerVisibleValue = dealerHand.length > 0 ? calculateHandValueClient([dealerHand[0]]) : 0;

  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center p-4 bg-gray-900 text-white">
      <Card className="w-full max-w-5xl bg-gray-800 border-gray-700 shadow-2xl">
        <CardHeader className="text-center bg-gray-700 rounded-t-lg p-4 flex flex-row justify-between items-center">
          <div className="flex items-center gap-2 text-lg text-muted-foreground">
            <Info className="h-5 w-5" /> Blackjack
          </div>
          <CardTitle className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-600">
            Blackjack
          </CardTitle>
          <div className="flex items-center gap-2 text-primary text-lg">
            <CheckCircle className="h-5 w-5" /> Fair Play
          </div>
        </CardHeader>
        <div className="text-center text-2xl font-bold text-primary animate-fade-in z-20 py-4">
          {message}
        </div>
        {globalHouseEdge >= 50 && (
            <p className="text-center text-red-500 font-bold mb-4">
                ⚠️ Warning: Global House Edge is set very high ({globalHouseEdge}%). This will significantly reduce payouts.
            </p>
        )}
        <CardContent className="flex flex-col gap-6 p-6 h-full">
          <div className="relative w-full flex-grow max-h-[60vh] min-h-[300px] bg-gradient-to-br from-green-800 to-green-950 rounded-lg shadow-inner flex flex-col justify-between items-center p-4 border border-green-700">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-3/4 h-3/4 border-2 border-green-600 rounded-full opacity-30"></div>
            </div>

            <div className="flex flex-col items-center space-y-2 z-10">
              <h3 className="text-sm font-semibold text-transparent bg-clip-text bg-gradient-to-r from-red-300 to-orange-400">
                Dealer ({gameState === "gameOver" ? dealerFullValueRef.current : dealerVisibleValue})
              </h3>
              <div className="flex gap-2 justify-center">
                {dealerHand.map((card, index) => (
                  <CardDisplay
                    key={index}
                    card={card}
                    hidden={gameState !== "gameOver" && index === 1}
                    className={cn(
                      "w-10 h-16 md:w-12 md:h-18 lg:w-14 lg:h-20 text-xs md:text-sm lg:text-base",
                      animateDealerCardIndex === index && "animate-deal-dealer-card"
                    )}
                    style={{ animationDelay: animateDealerCardIndex === index ? "0s" : undefined }}
                  />
                ))}
              </div>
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
              <h3 className="text-sm font-semibold text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-purple-400">Your Hand ({playerValueRef.current})</h3>
            </div>

            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-center space-y-1">
                <div className="w-14 h-20 md:w-16 md:h-24 lg:w-18 lg:h-26 bg-gray-600 rounded-lg shadow-md border border-gray-700 flex items-center justify-center text-white text-2xl font-serif italic">
                    FUN
                </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-4 justify-center items-center mt-4 bg-gray-700 p-4 rounded-lg">
            <div className="grid gap-2 w-full md:w-auto">
              <Label htmlFor="bet-amount" className="text-muted-foreground">Bet Amount ($FUN)</Label>
              <Input
                id="bet-amount"
                type="number"
                value={betAmount}
                onChange={(e) => setBetAmount(Math.max(1, parseFloat(e.target.value) || 0))}
                min="1"
                step="1"
                className="text-lg text-center bg-gray-900 border-gray-600 text-white"
                disabled={gameState !== "betting"}
              />
              <div className="flex gap-2 mt-2">
                <Button variant="outline" size="sm" className="flex-1 bg-secondary hover:bg-secondary/80 text-secondary-foreground" onClick={() => { setBetAmount(Math.max(1, Math.floor(betAmount / 2))); }} disabled={gameState !== "betting"}>1/2</Button>
                <Button variant="outline" size="sm" className="flex-1 bg-secondary hover:bg-secondary/80 text-secondary-foreground" onClick={() => { setBetAmount(betAmount * 2); }} disabled={gameState !== "betting"}>2x</Button>
                <Button variant="outline" size="sm" className="flex-1 bg-secondary hover:bg-secondary/80 text-secondary-foreground" onClick={() => { user && setBetAmount(user.balance); }} disabled={gameState !== "betting" || !user}>Max</Button>
              </div>
            </div>
            <div className="flex gap-2 w-full md:w-auto mt-4 md:mt-0">
              {gameState === "betting" && (
                <Button onClick={() => { dealInitialCards(); }} className="flex-1 text-lg py-6 bg-primary hover:bg-primary/90 text-primary-foreground" disabled={!user}>
                  Deal
                </Button>
              )}
              {gameState === "playerTurn" && (
                <>
                  <Button onClick={() => { hit(); }} className="flex-1 text-lg py-6 bg-blue-600 hover:bg-blue-700 text-white">
                    <Hand className="mr-2 h-5 w-5" /> Hit
                  </Button>
                  <Button onClick={() => { stand(); }} className="flex-1 text-lg py-6 bg-purple-600 hover:bg-purple-700 text-white">
                    <XCircle className="mr-2 h-5 w-5" /> Stand
                  </Button>
                  <Button variant="outline" className="flex-1 text-lg py-6 bg-secondary hover:bg-secondary/80 text-secondary-foreground" disabled>
                    Split
                  </Button>
                </>
              )}
            </div>
          </div>
          {!user && <p className="text-center text-sm text-destructive">Login to play</p>}

          <Separator className="bg-border" />

          <h3 className="text-xl font-semibold flex items-center gap-2 text-foreground">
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
                        ? "text-primary"
                        : result.outcome === "lose"
                        ? "text-destructive"
                        : "text-muted-foreground"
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

export default BlackjackGame;