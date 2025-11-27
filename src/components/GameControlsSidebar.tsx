"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChevronLeft, ChevronRight, Info, DollarSign, Repeat2, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext"; // Assuming AuthContext provides user balance

interface GameControlsSidebarProps {
  betAmount: number;
  setBetAmount: React.Dispatch<React.SetStateAction<number>>; // Corrected type here
  onPlaceBet: () => void;
  gameState: "betting" | "dealing" | "playing" | "gameOver";
  currentBetOn?: "player" | "banker" | "tie" | null; // For Baccarat
  onUndoBet?: () => void;
  onClearBets?: () => void;
  totalBet?: number; // Total bet for the current round
}

const GameControlsSidebar = ({
  betAmount,
  setBetAmount,
  onPlaceBet,
  gameState,
  currentBetOn,
  onUndoBet,
  onClearBets,
  totalBet = 0,
}: GameControlsSidebarProps) => {
  const { user } = useAuth();

  useEffect(() => {
    // When game state changes to betting, reset bet amount if needed
    if (gameState === "betting") {
      // setBetAmount(10); // Or keep previous bet
    }
  }, [gameState]);

  const handleBetAmountModifier = (modifier: "half" | "double" | "up" | "down") => {
    setBetAmount(prev => {
      let newAmount = prev;
      if (modifier === "half") newAmount = Math.max(1, Math.floor(prev / 2));
      if (modifier === "double") newAmount = prev * 2;
      if (modifier === "up") newAmount = prev + 1;
      if (modifier === "down") newAmount = Math.max(1, prev - 1);
      return newAmount;
    });
  };

  const isBettingDisabled = !user || gameState !== "betting" || totalBet <= 0;

  return (
    <aside className="w-72 bg-sidebar text-sidebar-foreground p-4 border-r border-sidebar-border flex flex-col h-full">
      <div className="flex justify-center mb-4">
        {/* Removed Tabs component and Auto tab, now just manual controls */}
        <div className="w-full space-y-4">
          {/* Total Bet Display */}
          <div className="space-y-2">
            <Label className="text-sm text-muted-foreground">Total Bet</Label>
            <div className="flex items-center justify-between bg-secondary p-2 rounded-md">
              <span className="text-lg font-bold text-foreground">{totalBet.toLocaleString()}</span>
              <span className="text-primary font-bold">$USD</span>
            </div>
          </div>

          {/* Bet Amount Input with modifiers */}
          <div className="space-y-2">
            <Label htmlFor="bet-amount" className="text-sm text-muted-foreground">Bet Amount</Label>
            <div className="flex items-center gap-2">
              <Input
                id="bet-amount"
                type="number"
                value={betAmount}
                onChange={(e) => setBetAmount(parseFloat(e.target.value) || 0)}
                min="1"
                step="1"
                className="text-lg text-center bg-input border-border text-foreground flex-grow"
                disabled={gameState !== "betting"}
              />
              <Button variant="outline" size="sm" className="bg-secondary hover:bg-secondary/80 text-secondary-foreground" onClick={() => handleBetAmountModifier("half")} disabled={gameState !== "betting"}>1/2</Button>
              <Button variant="outline" size="sm" className="bg-secondary hover:bg-secondary/80 text-secondary-foreground" onClick={() => handleBetAmountModifier("double")} disabled={gameState !== "betting"}>2x</Button>
            </div>
          </div>

          {/* Bet Button */}
          <Button
            onClick={onPlaceBet}
            className="w-full text-lg py-6 bg-primary hover:bg-primary/90 text-primary-foreground"
            disabled={isBettingDisabled}
          >
            <DollarSign className="mr-2 h-5 w-5" /> Bet
          </Button>
          {!user && <p className="text-center text-sm text-destructive">Login to play</p>}
        </div>
      </div>

      {/* Undo/Clear buttons at the bottom */}
      <div className="mt-auto pt-4 border-t border-sidebar-border flex justify-between gap-2">
        <Button variant="outline" className="flex-1 bg-secondary hover:bg-secondary/80 text-secondary-foreground" onClick={onUndoBet} disabled={gameState !== "betting" || !onUndoBet}>
          <Repeat2 className="mr-2 h-4 w-4" /> Undo
        </Button>
        <Button variant="outline" className="flex-1 bg-secondary hover:bg-secondary/80 text-secondary-foreground" onClick={onClearBets} disabled={gameState !== "betting" || !onClearBets}>
          <XCircle className="mr-2 h-4 w-4" /> Clear
        </Button>
      </div>
    </aside>
  );
};

export default GameControlsSidebar;