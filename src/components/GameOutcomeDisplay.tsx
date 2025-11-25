"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, RefreshCw, DollarSign } from "lucide-react";
import { cn } from "@/lib/utils";

interface GameOutcomeDisplayProps {
  outcome: "win" | "lose" | "push" | "cashed_out";
  betAmount: number;
  payout: number; // Net change in balance (winnings - bet or -bet)
  message?: string;
  onPlayAgain: () => void;
}

const GameOutcomeDisplay = ({
  outcome,
  betAmount,
  payout,
  message,
  onPlayAgain,
}: GameOutcomeDisplayProps) => {
  const isWin = outcome === "win" || outcome === "cashed_out";
  const isPush = outcome === "push";
  const isLose = outcome === "lose";

  const title = isWin ? "You Won!" : isLose ? "You Lost!" : "Push!";
  const icon = isWin ? <CheckCircle className="h-10 w-10 text-green-500" /> : isLose ? <XCircle className="h-10 w-10 text-red-500" /> : <RefreshCw className="h-10 w-10 text-blue-500" />;
  const textColor = isWin ? "text-green-500" : isLose ? "text-red-500" : "text-blue-500";
  const cardBorderColor = isWin ? "border-green-600" : isLose ? "border-red-600" : "border-blue-600";

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4 animate-fade-in">
      <Card className={cn("w-full max-w-md text-center shadow-2xl", cardBorderColor, "border-4")}>
        <CardHeader className="flex flex-col items-center justify-center space-y-4 p-6">
          {icon}
          <CardTitle className={cn("text-4xl font-bold", textColor)}>
            {title}
          </CardTitle>
          {message && <CardDescription className="text-lg text-muted-foreground">{message}</CardDescription>}
        </CardHeader>
        <CardContent className="space-y-4 p-6 pt-0">
          <div className="flex justify-between text-lg font-medium">
            <span>Bet Amount:</span>
            <span>{betAmount.toLocaleString()} $FUN</span>
          </div>
          <div className="flex justify-between text-lg font-bold">
            <span>{isWin ? "Winnings:" : isLose ? "Losses:" : "Returned:"}</span>
            <span className={textColor}>
              {payout >= 0 ? `+${payout.toLocaleString()}` : payout.toLocaleString()} $FUN
            </span>
          </div>
          <Button onClick={onPlayAgain} className="w-full text-lg py-6 mt-6 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white">
            <RefreshCw className="mr-2 h-5 w-5" /> Play Again
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default GameOutcomeDisplay;