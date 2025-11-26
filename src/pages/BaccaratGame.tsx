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
import CardDisplay from "@/components/CardDisplay"; // Import the new CardDisplay component
import GameControlsSidebar from "@/components/GameControlsSidebar"; // Import the GameControlsSidebar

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

// Removed BaccaratGameProps as state is now internal
// interface BaccaratGameProps {
//   betAmount: number;
//   setBetAmount: (amount: number) => void;
//   gameState: "betting" | "dealing" | "gameOver";
//   setGameState: (state: "betting" | "dealing" | "gameOver") => void;
//   currentBetOn: "player" | "banker" | "tie" | null;
//   setBaccaratCurrentBetOn: (bet: "player" | "banker" | "tie" | null) => void;
//   setBaccaratTotalBet: (total: number) => void;
// }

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

const BaccaratGame = () => { // No props needed here anymore
  const { user, updateBalance } = useAuth();
  const [deck, setDeck] = useState<GameCard[]>([]);
  const [playerHand, setPlayerHand] = useState<GameCard[]>([]);
  const [bankerHand, setBankerHand] = useState<GameCard[]>([]);
  const [message, setMessage] = useState<string>("Place your bet!");
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [bets, setBets] = useState<Record<"player" | "banker" | "tie", number>>({
    player: 0,
    banker: 0,
    tie: 0,
  });
  const [lastBets, setLastBets] = useState<Record<"player" | "banker" | "tie", number>>({
    player: 0,
    banker: 0,
    tie: 0,
  });

  // Internal state for game controls
  const [betAmount, setBetAmount] = useState<number>(10);
  const [gameState, setGameState] = useState<"betting" | "dealing" | "gameOver">("betting");
  const [currentBetOn, setCurrentBetOn] = useState<"player" | "banker" | "tie" | null>(null);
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
    setMessage("Place your bet!");
    setAnimatePlayerCardIndex(null);
    setAnimateBankerCardIndex(null);
    setLastGameOutcome(null);
    setLastGameMessage("");
    setShowOutcomeDisplay(false);
    setBets({ player: 0, banker: 0, tie: 0 });
    setCurrentBetOn(null); // Use internal state
    setTotalBet(0); // Use internal state
  }, []);

  useEffect(() => {
    initializeGame();
  }, [initializeGame]);

  useEffect(() => {
    const currentTotalBet = bets.player + bets.banker + bets.tie;
    setTotalBet(currentTotalBet); // Update internal totalBet
  }, [bets]);

  const handlePlaceBetZone = (betType: "player" | "banker" | "tie") => {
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
    setCurrentBetOn(betType); // Highlight the last bet placed
    setMessage(`Bet placed on ${betType.charAt(0).toUpperCase() + betType.slice(1)}!`);
  };

  const handleBetAndDeal = () => { // Renamed from onPlaceBetFromSidebar
    const currentTotalBet = bets.player + bets.banker + bets.tie;
    if (currentTotalBet === 0) {
      toast.error("Please place a bet on Player, Banker, or Tie.");
      return;
    }
    if (!user || user.balance < currentTotalBet) {
      toast.error("Insufficient funds for total bet.");
      return;
    }

    setLastBets(bets); // Store bets for resolution
    updateBalance(-currentTotalBet); // Deduct total bet immediately
    setLastGameBetAmount(currentTotalBet); // Store total bet for outcome display
    dealCards();
  };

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

    // Deal initial two cards to Player and Banker with animations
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

        // Reset animation indices after initial deal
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
            }, delay);
            delay += 500; // Animation duration
            setTimeout(() => setAnimateBankerCardIndex(null), delay);
        }
    }

    setDeck(deckAfterDraws); // Update deck after all draws

    // After all potential draws and animations, determine the winner
    setTimeout(() => determineWinner(finalPlayerHand, finalBankerHand), delay + 1000);
  }, []);

  const determineWinner = useCallback((pHand: GameCard[], bHand: GameCard[]) => {
    const playerFinalValue = calculateBaccaratHandValue(pHand);
    const bankerFinalValue = calculateBaccaratHandValue(bHand);

    let totalWinnings = 0;
    let outcome: "win" | "lose" | "push" = "lose";
    let messageText = "";

    // Resolve Player bets
    if (lastBets.player > 0) {
      if (playerFinalValue > bankerFinalValue) {
        totalWinnings += lastBets.player * 2; // 1:1 payout
        outcome = "win";
        messageText = "Player Wins!";
      } else if (playerFinalValue === bankerFinalValue) {
        totalWinnings += lastBets.player; // Push
        outcome = "push";
        messageText = "It's a Tie!";
      } else {
        outcome = "lose";
        messageText = "Banker Wins!";
      }
    }

    // Resolve Banker bets
    if (lastBets.banker > 0) {
      if (bankerFinalValue > playerFinalValue) {
        totalWinnings += lastBets.banker * 1.95; // 1:1 minus 5% commission
        outcome = "win";
        messageText = "Banker Wins!";
      } else if (playerFinalValue === bankerFinalValue) {
        totalWinnings += lastBets.banker; // Push
        outcome = "push";
        messageText = "It's a Tie!";
      } else {
        outcome = "lose";
        messageText = "Player Wins!";
      }
    }

    // Resolve Tie bets
    if (lastBets.tie > 0) {
      if (playerFinalValue === bankerFinalValue) {
        totalWinnings += lastBets.tie * 9; // 8:1 or 9:1 payout
        outcome = "win";
        messageText = "It's a Tie!";
      } else {
        outcome = "lose";
        messageText = "No Tie.";
      }
    }

    const netPayout = totalWinnings - lastGameBetAmount;
    updateBalance(netPayout);

    setMessage(messageText);
    setGameState("gameOver");

    const newResult: GameResult = {
      betAmount: lastGameBetAmount,
      betOn: currentBetOn || "player", // Default to player if no specific bet was highlighted
      outcome,
      payout: netPayout,
      timestamp: new Date().toLocaleTimeString(),
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));

    setLastGameOutcome(outcome);
    setLastGamePayout(netPayout);
    setLastGameBetAmount(lastGameBetAmount);
    setLastGameMessage(messageText);

    setTimeout(() => {
      setShowOutcomeDisplay(true);
    }, 1500);
  }, [lastBets, lastGameBetAmount, currentBetOn, updateBalance, setGameState]);

  const onUndoBet = () => {
    if (gameState !== "betting") return;
    // Simple undo: remove the last bet amount from the last bet type
    // This is a simplified undo. A more robust system would track each chip placed.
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

  return (
    <div className="flex min-h-[calc(100vh-64px)]"> {/* Use flex to arrange sidebar and game content */}
      <GameControlsSidebar
        betAmount={betAmount}
        setBetAmount={setBetAmount}
        onPlaceBet={handleBetAndDeal} // Pass the function to trigger deal
        gameState={gameState}
        currentBetOn={currentBetOn}
        onUndoBet={onUndoBet}
        onClearBets={onClearBets}
        totalBet={totalBet}
      />
      <div className="flex-grow flex flex-col items-center justify-center p-4 bg-background text-foreground">
        <div className="relative w-full max-w-6xl aspect-[16/9] bg-gradient-to-br from-gray-800 to-gray-950 rounded-lg shadow-2xl flex flex-col justify-between items-center p-4 border border-gray-700">
          {/* Table Felt Background */}
          <div className="absolute inset-0 bg-gradient-to-br from-green-800 to-green-950 rounded-lg"></div>

          {/* Game Message */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center text-3xl font-bold text-yellow-400 animate-fade-in z-30">
            {message}
          </div>

          {/* Player Hand */}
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

          {/* Banker Hand */}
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

          {/* Multiplier Display (Placeholder for Baccarat) */}
          {gameState === "gameOver" && (
            <div className="absolute bottom-1/2 left-1/2 -translate-x-1/2 translate-y-1/2 bg-green-600 text-white px-4 py-2 rounded-md font-bold text-2xl z-30 animate-fade-in">
              {lastGameOutcome === "win" ? `+${lastGamePayout.toLocaleString()} $FUN` : lastGameOutcome === "lose" ? `-${lastGameBetAmount.toLocaleString()} $FUN` : "Push"}
            </div>
          )}

          {/* Betting Zones */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-4 z-10">
            <div
              className={cn(
                "w-40 h-28 rounded-lg border-2 flex flex-col items-center justify-center text-lg font-bold uppercase transition-all duration-200 cursor-pointer",
                "bg-blue-900/30 border-blue-800 text-blue-200 hover:bg-blue-800/50",
                (currentBetOn === "player" || bets.player > 0) && gameState === "betting" && "bg-blue-700 border-blue-500 text-white shadow-lg scale-105",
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
                (currentBetOn === "tie" || bets.tie > 0) && gameState === "betting" && "bg-green-700 border-green-500 text-white shadow-lg scale-105",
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
                (currentBetOn === "banker" || bets.banker > 0) && gameState === "betting" && "bg-red-700 border-red-500 text-white shadow-lg scale-105",
                gameState !== "betting" && "opacity-70 cursor-not-allowed"
              )}
              onClick={() => handlePlaceBetZone("banker")}
            >
              Banker
              <span className="text-sm font-normal mt-1">{bets.banker.toLocaleString()} $FUN</span>
            </div>
          </div>

          {/* Deck (simulated) */}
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