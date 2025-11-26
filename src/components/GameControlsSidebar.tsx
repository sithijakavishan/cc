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

const chipValues = [1, 10, 100, 1000, 10000]; // Example chip values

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
  const [selectedChip, setSelectedChip] = useState<number>(100); // Default selected chip

  useEffect(() => {
    // When game state changes to betting, reset bet amount if needed
    if (gameState === "betting") {
      // setBetAmount(10); // Or keep previous bet
    }
  }, [gameState]);

  const handleChipSelect = (value: number) => {
    setSelectedChip(value);
    setBetAmount(value); // Set bet amount to selected chip value
  };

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
        <Tabs defaultValue="manual" className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-secondary">
            <TabsTrigger value="manual">Manual</TabsTrigger>
            <TabsTrigger value="auto" disabled>Auto</TabsTrigger>
          </TabsList>
          <TabsContent value="manual" className="mt-4 space-y-4">
            {/* Chip Value Selector */}
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground flex items-center gap-1">
                Chip Value ({betAmount.toLocaleString()}) <Info className="h-3 w-3" />
              </Label>
              <div className="flex items-center justify-between gap-2">
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-sidebar-accent">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="flex flex-grow justify-center gap-1">
                  {chipValues.map((value) => (
                    <Button
                      key={value}
                      variant="ghost"
                      size="sm"
                      className={cn(
                        "relative h-10 w-10 rounded-full flex items-center justify-center text-xs font-semibold",
                        "bg-yellow-600 text-yellow-50 hover:bg-yellow-700",
                        selectedChip === value && "ring-2 ring-primary ring-offset-2 ring-offset-sidebar"
                      )}
                      onClick={() => handleChipSelect(value)}
                      disabled={gameState !== "betting"}
                    >
                      {value >= 1000 ? `${value / 1000}K` : value}
                    </Button>
                  ))}
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:bg-sidebar-accent">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Total Bet Display */}
            <div className="space-y-2">
              <Label className="text-sm text-muted-foreground">Total Bet</Label>
              <div className="flex items-center justify-between bg-secondary p-2 rounded-md">
                <span className="text-lg font-bold text-foreground">{totalBet.toLocaleString()}</span>
                <span className="text-primary font-bold">$FUN</span>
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
          </TabsContent>
        </Tabs>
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