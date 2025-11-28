"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { History, Crown, XCircle, Hand, CheckCircle, Info, RefreshCw } from "lucide-react"; // Added RefreshCw icon
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay";
import CardDisplay from "@/components/CardDisplay"; // Re-import CardDisplay from components
import { useBlackjackGame } from "@/hooks/useBlackjackGame"; // Import the new hook

const BlackjackGame = () => {
  const { user, globalSettings } = useAuth();
  const {
    playerHand,
    dealerHand,
    betAmount,
    setBetAmount,
    gameState,
    gameResults,
    message,
    animatePlayerCardIndex,
    animateDealerCardIndex,
    lastGameOutcome,
    lastGamePayout,
    lastGameBetAmount,
    lastGameMessage,
    showOutcomeDisplay,
    lastBetId, // Destructure lastBetId
    playerValue,
    dealerVisibleValue,
    dealerFullValue,
    initializeGame,
    dealInitialCards,
    hit,
    stand,
  } = useBlackjackGame();

  return (
    <div className="flex flex-col p-4 bg-gray-900 text-white flex-grow">
      <Card className="w-full max-w-5xl bg-gray-800 border-gray-700 shadow-2xl mx-auto">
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
        {/* Status indicator */}
        <div className="text-center text-sm text-muted-foreground mb-2">
          Status: {user ? `Logged in as ${user.email.split('@')[0]}` : "Not logged in"} | Game State: {gameState}
        </div>
        {globalSettings.globalHouseEdge >= 50 && (
            <p className="text-center text-red-500 font-bold mb-4">
                ⚠️ Warning: Global House Edge is set very high ({globalSettings.globalHouseEdge}%). This will significantly reduce payouts.
            </p>
        )}
        <CardContent className="flex flex-col gap-6 p-6 h-full">
          <div className="relative w-full flex-grow min-h-[300px] bg-gradient-to-br from-green-800 to-green-950 rounded-lg shadow-inner flex flex-col justify-between items-center p-4 border border-green-700">
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-3/4 h-3/4 border-2 border-green-600 rounded-full opacity-30"></div>
            </div>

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
              <h3 className="text-sm font-semibold text-transparent bg-clip-text bg-gradient-to-r from-blue-300 to-purple-400">Your Hand ({playerValue})</h3>
            </div>

            <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col items-center space-y-1">
                <div className="w-14 h-20 md:w-16 md:h-24 lg:w-18 lg:h-26 rounded-lg shadow-md border card-back-pattern">
                </div>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-4 justify-center items-center bg-gray-700 p-4 rounded-lg">
            <div className="grid gap-2 w-full md:w-auto">
              <Label htmlFor="bet-amount" className="text-muted-foreground">Bet Amount ($USD)</Label>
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
              {/* Always render the Deal button, but disable it if not in betting state or not logged in */}
              <Button 
                onClick={() => { dealInitialCards(); }} 
                className="flex-1 text-lg py-6 bg-primary hover:bg-primary/90 text-primary-foreground" 
                disabled={!user || gameState !== "betting"} // Explicitly disable if no user or not betting
              >
                Deal
              </Button>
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
          {/* Move the login message here, directly below the controls, and make it conditional on the Deal button's disabled state */}
          {(!user || gameState !== "betting") && (
            <p className="text-center text-sm text-destructive mt-2">
              {!user ? "Login to play" : gameState !== "betting" ? "Game in progress, please wait or reset." : ""}
            </p>
          )}
          {gameState !== "betting" && (
            <Button onClick={initializeGame} className="w-full mt-4 text-lg py-4 bg-red-600 hover:bg-red-700 text-white">
              <RefreshCw className="mr-2 h-5 w-5" /> Reset Game
            </Button>
          )}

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
                      {result.timestamp} - Bet: {result.betAmount.toLocaleString()} $USD
                    </span>
                    <span className="font-bold flex items-center gap-1">
                      {result.outcome === "win" ? `+${result.payout.toLocaleString()}` : result.outcome === "lose" ? `-${result.betAmount.toLocaleString()}` : "Push"} $USD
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
          betId={lastBetId}
        />
      )}
    </div>
  );
};

export default BlackjackGame;