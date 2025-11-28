"use client";

import React, { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useGame } from "@/context/GameContext";
import { History } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay";
import CardDisplay from "@/components/CardDisplay";
import GameControlsSidebar from "@/components/GameControlsSidebar";
import { useBaccaratGame } from "@/hooks/useBaccaratGame";
import { calculateBaccaratHandValue } from "@/utils/baccarat";

const BaccaratGame = () => {
  const { user } = useAuth();
  const { setActiveBetGame } = useGame();
  const {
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
    setBetAmount,
    handlePlaceBetZone,
    handleBetAndDeal,
    onUndoBet,
    onClearBets,
    initializeGame,
  } = useBaccaratGame();

  const playerValue = calculateBaccaratHandValue(playerHand);
  const bankerValue = calculateBaccaratHandValue(bankerHand);

  useEffect(() => {
    if (gameState === "dealing") {
      setActiveBetGame("Baccarat");
    } else {
      setActiveBetGame(null);
    }
    return () => setActiveBetGame(null);
  }, [gameState, setActiveBetGame]);

  return (
    <div className="flex flex-grow"> {/* Changed from min-h-[calc(100vh-64px)] to flex-grow */}
      <GameControlsSidebar
        betAmount={betAmount}
        setBetAmount={setBetAmount}
        onPlaceBet={handleBetAndDeal}
        gameState={gameState}
        currentBetOn={currentBetOn}
        onUndoBet={onUndoBet}
        onClearBets={onClearBets}
        totalBet={totalBet}
      />
      <div className="flex-grow flex flex-col items-center justify-center p-4 bg-background text-foreground">
        <div className="relative w-full max-w-5xl aspect-[16/9] bg-gradient-to-br from-gray-800 to-gray-950 rounded-lg shadow-2xl flex flex-col justify-between items-center p-4 border border-gray-700">
          <div className="absolute inset-0 bg-gradient-to-br from-green-800 to-green-950 rounded-lg"></div>

          {/* Game Message with new styling */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 text-center px-4 py-2 rounded-lg z-30 animate-fade-in">
            <p className="text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-cyan-200 to-fuchsia-400">
              {message}
            </p>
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
              {lastGameOutcome === "win" ? `+${lastGamePayout.toLocaleString()} $USD` : lastGameOutcome === "lose" ? `-${lastGameBetAmount.toLocaleString()} $USD` : "Push"}
            </div>
          )}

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
              <span className="text-sm font-normal mt-1">1:1</span>
              <span className="text-sm font-normal mt-1">{bets.player.toLocaleString()} $USD</span>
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
              <span className="text-sm font-normal mt-1">8:1</span>
              <span className="text-sm font-normal mt-1">{bets.tie.toLocaleString()} $USD</span>
            </div>

            <div
              className={cn(
                "w-40 h-28 rounded-lg border-2 flex flex-col items-center justify-center text-lg font-bold uppercase transition-all duration-200 cursor-pointer",
                "bg-purple-900/30 border-purple-800 text-purple-200 hover:bg-purple-800/50",
                (currentBetOn === "banker" || bets.banker > 0) && gameState === "betting" && "bg-purple-700 border-purple-500 text-white shadow-lg scale-105",
                gameState !== "betting" && "opacity-70 cursor-not-allowed"
              )}
              onClick={() => handlePlaceBetZone("banker")}
            >
              Banker
              <span className="text-sm font-normal mt-1">0.95:1</span>
              <span className="text-sm font-normal mt-1">{bets.banker.toLocaleString()} $USD</span>
            </div>
          </div>

          <div className="absolute top-4 right-4 flex flex-col items-center space-y-1 z-20">
            <div className="w-16 h-24 rounded-lg shadow-md border card-back-pattern"></div>
          </div>
        </div>

        <div className="flex gap-4 mt-6 w-full max-w-5xl">
          <button onClick={initializeGame} className="flex-1 px-6 py-2 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white font-bold rounded-lg">
            New Game
          </button>
        </div>

        <div className="w-full max-w-5xl mt-6 bg-gray-800 rounded-lg p-4 border border-gray-700">
          <div className="flex items-center gap-2 mb-4 text-lg font-bold text-primary">
            <History className="h-5 w-5" /> Recent Games
          </div>
          <Separator className="bg-gray-700 mb-4" />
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
                      {result.timestamp} - {result.winningHand.toUpperCase()} {result.autoCompleted && <span className="text-xs text-yellow-500 ml-1">(Auto-completed)</span>} - Bet: {result.betAmount.toLocaleString()} $USD
                    </span>
                    <span className="font-bold flex items-center gap-1">
                      {result.outcome === "win" ? `+${result.payout.toLocaleString()}` : result.outcome === "lose" ? `-${result.betAmount.toLocaleString()}` : "Push"} $USD
                    </span>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        {showOutcomeDisplay && lastGameOutcome && (
          <GameOutcomeDisplay
            outcome={lastGameOutcome}
            betAmount={lastGameBetAmount}
            payout={lastGamePayout}
            message={lastGameMessage}
            onPlayAgain={initializeGame}
            betId={null}
          />
        )}
      </div>
    </div>
  );
};

export default BaccaratGame;