"use client";

import React, { useState, useEffect, useCallback } from "react";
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
// Removed: import { useSound } from "@/context/SoundContext";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay"; // Import the new component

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
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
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

const CardDisplay = ({ card, hidden = false, className, style }: { card: GameCard; hidden?: boolean; className?: string; style?: React.CSSProperties }) => (
  <div
    className={cn(
      "relative w-14 h-20 md:w-16 md:h-24 lg:w-18 lg:h-26 bg-white rounded-lg shadow-md flex flex-col items-center justify-center text-sm md:text-base lg:text-lg font-bold border border-gray-300", // Smaller card size and text
      hidden && "bg-gray-600 text-gray-600 border-gray-700", // Card back style, changed to gray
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
        <span className="text-xl md:text-2xl lg:text-3xl">{card.suit}</span> {/* Smaller suit text */}
      </>
    ) : (
      <span className="text-white text-2xl font-serif italic">FUN</span> // Simple card back text, smaller
    )}
  </div>
);

const BlackjackGame = () => {
  const { user, updateBalance, globalSettings } = useAuth();
  // Removed: const { play } = useSound();
  const [deck, setDeck] = useState<GameCard[]>([]);
  const [playerHand, setPlayerHand] = useState<GameCard[]>([]);
  const [dealerHand, setDealerHand] = useState<GameCard[]>([]);
  const [betAmount, setBetAmount] = useState<number>(10);
  const [gameState, setGameState] = useState<"betting" | "dealing" | "playerTurn" | "dealerTurn" | "gameOver">(
    "betting"
  );
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [message, setMessage] = useState<string>("Place your bet!");

  // New state for animating individual cards
  const [animatePlayerCardIndex, setAnimatePlayerCardIndex] = useState<number | null>(null);
  const [animateDealerCardIndex, setAnimateDealerCardIndex] = useState<number | null>(null);

  // State for GameOutcomeDisplay
  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0); // Stores the total bet for the current game
  const [lastGameMessage, setLastGameMessage] = useState<string>(""); // New state for the specific message for the outcome display
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false); // New state for outcome display


  const initializeGame = useCallback(() => {
    setDeck(createDeck());
    setPlayerHand([]);
    setDealerHand([]);
    setGameState("betting");
    setMessage("Place your bet!");
    setAnimatePlayerCardIndex(null); // Reset animation indices
    setAnimateDealerCardIndex(null); // Reset animation indices
    setLastGameOutcome(null); // Reset outcome display
    setLastGameMessage(""); // Reset outcome display message
    setShowOutcomeDisplay(false); // Reset outcome display visibility
    setLastGameBetAmount(0); // Reset total bet for the new game
    // Removed: play("shuffle"); // Play sound
  }, []);

  useEffect(() => {
    initializeGame();
  }, [initializeGame]);

  // Modified endGame to accept a specific message for the outcome display
  const endGame = useCallback((outcome: "win" | "lose" | "push", basePayout: number, finalMessage: string) => {
    setGameState("gameOver");
    let balanceChange = 0;
    const houseEdgeFactor = 1 - (globalSettings.globalHouseEdge / 100);

    if (outcome === "win") {
      const actualPayout = basePayout * houseEdgeFactor;
      balanceChange = actualPayout - lastGameBetAmount; // Use lastGameBetAmount for correct deduction
      toast.success(`${finalMessage} Gained ${balanceChange.toLocaleString()} $FUN.`);
      // Removed: play("win"); // Play sound
    } else if (outcome === "lose") {
      balanceChange = -lastGameBetAmount; // Use lastGameBetAmount for correct deduction
      toast.error(`${finalMessage} Lost ${lastGameBetAmount.toLocaleString()} $FUN.`);
      // Removed: play("lose"); // Play sound
    } else { // push
      balanceChange = 0;
      toast.info(`${finalMessage} Your bet is returned.`);
      // Removed: play("stand"); // Neutral sound for push
    }
    updateBalance(balanceChange);

    const newResult: GameResult = {
      betAmount: lastGameBetAmount, // Record the actual bet amount for the game
      outcome,
      payout: balanceChange,
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));

    // Set states for GameOutcomeDisplay
    setLastGameOutcome(outcome);
    setLastGamePayout(balanceChange);
    setLastGameBetAmount(lastGameBetAmount); // Ensure this is correctly passed
    setLastGameMessage(finalMessage); // Explicitly set the message for the display
    
    // Show outcome display immediately
    setShowOutcomeDisplay(true);
  }, [globalSettings.globalHouseEdge, updateBalance, lastGameBetAmount]);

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
      basePayout = lastGameBetAmount * 2; // Standard 1:1 payout for non-blackjack win
      finalMessage = "Dealer busted! You win!";
    } else if (playerValue > dealerValue) {
      outcome = "win";
      basePayout = lastGameBetAmount * 2; // Standard 1:1 payout
      finalMessage = "You win!";
    } else if (dealerValue > playerValue) {
      outcome = "lose";
      finalMessage = "Dealer wins!";
    } else {
      outcome = "push";
      basePayout = lastGameBetAmount; // Return original bet
      finalMessage = "It's a push!";
    }
    endGame(outcome, basePayout, finalMessage);
  }, [playerHand, endGame, lastGameBetAmount]);

  const dealerTurn = useCallback(() => {
    setGameState("dealerTurn");
    let currentDealerHand = [...dealerHand];
    let currentDeck = [...deck];

    const playDealer = () => {
      let dealerValue = calculateHandValue(currentDealerHand);
      if (dealerValue < 17) {
        setMessage("Dealer hits...");
        // Removed: play("hit"); // Play sound
        setTimeout(() => {
          const newCard = currentDeck.pop()!;
          currentDealerHand.push(newCard);
          setDealerHand([...currentDealerHand]);
          setDeck([...currentDeck]);
          setAnimateDealerCardIndex(currentDealerHand.length - 1); // Animate the new card
          setTimeout(() => setAnimateDealerCardIndex(null), 500); // Reset after animation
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
        // Removed: play("shuffle"); // Play sound
    }

    updateBalance(-betAmount); // Deduct initial bet immediately
    setLastGameBetAmount(betAmount); // Store initial bet for game resolution
    // Removed: play("chip"); // Sound for placing bet

    const newDeck = [...deck];
    const newPlayerHand: GameCard[] = [];
    const newDealerHand: GameCard[] = [];

    // Deal cards with a slight delay for animation effect
    setGameState("dealing");
    setMessage("Dealing cards...");

    // Player Card 1
    setTimeout(() => {
        newPlayerHand.push(newDeck.pop()!);
        setPlayerHand([...newPlayerHand]);
        setAnimatePlayerCardIndex(0); // Animate first player card
        // Removed: play("deal"); // Play sound
    }, 500);

    // Dealer Card 1
    setTimeout(() => {
        newDealerHand.push(newDeck.pop()!);
        setDealerHand([...newDealerHand]);
        setAnimateDealerCardIndex(0); // Animate first dealer card
        // Removed: play("deal"); // Play sound
    }, 1000);

    // Player Card 2
    setTimeout(() => {
        newPlayerHand.push(newDeck.pop()!);
        setPlayerHand([...newPlayerHand]);
        setAnimatePlayerCardIndex(1); // Animate second player card
        // Removed: play("deal"); // Play sound
    }, 1500);

    // Dealer Card 2
    setTimeout(() => {
        newDealerHand.push(newDeck.pop()!);
        setDealerHand([...newDealerHand]);
        setAnimateDealerCardIndex(1); // Animate second dealer card
        setDeck(newDeck); // Update deck after all initial cards are dealt
        // Removed: play("deal"); // Play sound
        
        // Reset animation indices after initial deal
        setTimeout(() => {
          setAnimatePlayerCardIndex(null);
          setAnimateDealerCardIndex(null);
          setGameState("playerTurn");
          setMessage("Your turn!");

          // Check for immediate blackjack
          const playerValue = calculateHandValue(newPlayerHand);
          const dealerValue = calculateHandValue([newDealerHand[0]]);
          
          if (playerValue === 21) {
              if (dealerValue === 11) { // Dealer shows an Ace
                  setMessage("Checking for dealer blackjack...");
                  setTimeout(() => {
                      const fullDealerValue = calculateHandValue(newDealerHand);
                      if (fullDealerValue === 21) {
                          // Both have Blackjack, it's a push. Base payout is original bet returned.
                          endGame("push", lastGameBetAmount, "Both have Blackjack! It's a push.");
                      } else {
                          // Player Blackjack, pays 3:2. Base payout is 2.5x original bet (original bet + 1.5x profit).
                          endGame("win", lastGameBetAmount * 2.5, "Blackjack! You win with Blackjack!"); 
                      }
                  }, 1500);
              } else {
                  // Player Blackjack, pays 3:2. Base payout is 2.5x original bet.
                  endGame("win", lastGameBetAmount * 2.5, "Blackjack! You win with Blackjack!"); 
              }
          }
        }, 500); // Allow animation to finish
    }, 2000); // Delay for dealer's second card
  };

  const hit = () => {
    if (gameState !== "playerTurn" || deck.length === 0) return;
    // Removed: play("hit"); // Play sound

    const newDeck = [...deck];
    const newCard = newDeck.pop()!;
    const newPlayerHand = [...playerHand, newCard];
    setPlayerHand(newPlayerHand);
    setDeck(newDeck);
    setAnimatePlayerCardIndex(newPlayerHand.length - 1); // Animate the new card

    setTimeout(() => setAnimatePlayerCardIndex(null), 500); // Reset after animation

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
    // Removed: play("stand"); // Play sound
    setMessage("You stand. Dealer's turn.");
    setTimeout(dealerTurn, 1000);
  };

  const handleDoubleDown = () => {
    if (!user) {
      toast.error("You must be logged in to play.");
      return;
    }
    if (gameState !== "playerTurn" || playerHand.length !== 2) {
      toast.error("You can only double down on your first turn with two cards.");
      return;
    }
    if (user.balance < betAmount) {
      toast.error("Insufficient funds to double down.");
      return;
    }

    // Deduct an additional bet
    updateBalance(-betAmount);
    setLastGameBetAmount(prevBet => prevBet + betAmount); // Double the recorded bet amount
    // Removed: play("chip"); // Sound for placing additional bet

    setMessage("Doubling down! Dealing one more card, then you will stand automatically."); // Clarified message
    setGameState("dealing"); // Temporarily set to dealing for animation

    const newDeck = [...deck];
    const newCard = newDeck.pop()!;
    const newPlayerHand = [...playerHand, newCard];
    setPlayerHand(newPlayerHand);
    setDeck(newDeck);
    setAnimatePlayerCardIndex(newPlayerHand.length - 1); // Animate the new card

    setTimeout(() => {
      setAnimatePlayerCardIndex(null); // Reset animation
      const playerValue = calculateHandValue(newPlayerHand);
      if (playerValue > 21) {
        endGame("lose", 0, "Bust after double down!");
      } else {
        setMessage("You doubled down and stand. Dealer's turn.");
        dealerTurn(); // Automatically stand after doubling
      }
    }, 1500); // Delay to show the card being dealt
  };

  const playerValue = calculateHandValue(playerHand);
  const dealerVisibleValue = dealerHand.length > 0 ? calculateHandValue([dealerHand[0]]) : 0;
  const dealerFullValue = calculateHandValue(dealerHand);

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
        {/* Game Message moved here, outside the table */}
        <div className="text-center text-2xl font-bold text-primary animate-fade-in z-20 py-4">
          {message}
        </div>
        <CardContent className="flex flex-col gap-6 p-6 h-full">
          <div className="relative w-full flex-grow max-h-[60vh] min-h-[300px] bg-gradient-to-br from-green-800 to-green-950 rounded-lg shadow-inner flex flex-col justify-between items-center p-4 border border-green-700">
            {/* Table Oval */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-3/4 h-3/4 border-2 border-green-600 rounded-full opacity-30"></div>
            </div>

            {/* Dealer's Hand */}
            <div className="flex flex-col items-center space-y-2 z-10">
              <h3 className="text-sm font-semibold text-transparent bg-clip-text bg-gradient-to-r from-red-300 to-orange-400">
                Dealer ({gameState === "gameOver" ? dealerFullValue : dealerVisibleValue})
              </h3>
              <div className="flex gap-2 justify-center">
                {dealerHand.map((card, index) => (
                  <CardDisplay
                    key={index}
                    card={card}
                    hidden={gameState !== "gameOver" && index === 1}
                    className={cn(
                      "w-10 h-16 md:w-12 md:h-18 lg:w-14 lg:h-20 text-xs md:text-sm lg:text-base", // Smaller size for dealer cards
                      animateDealerCardIndex === index && "animate-deal-dealer-card"
                    )}
                    style={{ animationDelay: animateDealerCardIndex === index ? "0s" : undefined }}
                  />
                ))}
              </div>
            </div>

            {/* Player's Hand */}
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
              <h3 className="text-sm font-semibold text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-purple-400">Your Hand ({playerValue})</h3>
            </div>

            {/* Deck (simulated) */}
            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-center space-y-1">
                <div className="w-14 h-20 md:w-16 md:h-24 lg:w-18 lg:h-26 bg-gray-600 rounded-lg shadow-md border border-gray-700 flex items-center justify-center text-white text-2xl font-serif italic">
                    FUN
                </div>
                <span className="text-sm text-muted-foreground">Deck ({deck.length})</span>
            </div>
          </div>

          {/* Game Controls */}
          <div className="flex flex-col md:flex-row gap-4 justify-center items-center mt-4 bg-gray-700 p-4 rounded-lg">
            <div className="grid gap-2 w-full md:w-auto">
              <Label htmlFor="bet-amount" className="text-muted-foreground">Bet Amount ($FUN)</Label>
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
                <Button variant="outline" size="sm" className="flex-1 bg-secondary hover:bg-secondary/80 text-secondary-foreground" onClick={() => { setBetAmount(Math.max(1, Math.floor(betAmount / 2))); /* Removed: play("click"); */ }} disabled={gameState !== "betting"}>1/2</Button>
                <Button variant="outline" size="sm" className="flex-1 bg-secondary hover:bg-secondary/80 text-secondary-foreground" onClick={() => { setBetAmount(betAmount * 2); /* Removed: play("click"); */ }} disabled={gameState !== "betting"}>2x</Button>
                <Button variant="outline" size="sm" className="flex-1 bg-secondary hover:bg-secondary/80 text-secondary-foreground" onClick={() => { user && setBetAmount(user.balance); /* Removed: play("click"); */ }} disabled={gameState !== "betting" || !user}>Max</Button>
              </div>
            </div>
            <div className="flex gap-2 w-full md:w-auto mt-4 md:mt-0">
              {gameState === "betting" && (
                <Button onClick={() => { dealInitialCards(); /* Removed: play("click"); */ }} className="flex-1 text-lg py-6 bg-primary hover:bg-primary/90 text-primary-foreground" disabled={!user}>
                  Deal
                </Button>
              )}
              {gameState === "playerTurn" && (
                <>
                  <Button onClick={() => { hit(); /* Removed: play("click"); */ }} className="flex-1 text-lg py-6 bg-blue-600 hover:bg-blue-700 text-white">
                    <Hand className="mr-2 h-5 w-5" /> Hit
                  </Button>
                  <Button onClick={() => { stand(); /* Removed: play("click"); */ }} className="flex-1 text-lg py-6 bg-purple-600 hover:bg-purple-700 text-white">
                    <XCircle className="mr-2 h-5 w-5" /> Stand
                  </Button>
                  <Button 
                    onClick={() => { handleDoubleDown(); /* Removed: play("click"); */ }} 
                    className="flex-1 text-lg py-6 bg-yellow-600 hover:bg-yellow-700 text-white"
                    disabled={gameState !== "playerTurn" || playerHand.length !== 2 || !user || (user && user.balance < betAmount)}
                  >
                    Double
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

          {/* Recent Games History */}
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