"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

const BetSlip = () => {
  return (
    <aside className="w-72 bg-background text-foreground p-4 border-l border-border flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-foreground">Bet Slip</h2>
        <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
          <Trash2 className="h-4 w-4 mr-1" /> Clear All
        </Button>
      </div>

      <div className="flex-grow flex items-center justify-center text-center text-muted-foreground text-sm">
        <p>Bet Slip is Empty<br />Start Betting Now!</p>
      </div>

      <div className="mt-auto pt-4 border-t border-border space-y-3">
        <div className="flex justify-between text-sm">
          <span>Total Stake:</span>
          <span className="text-foreground">0.00000000</span>
        </div>
        <div className="flex justify-between text-sm">
          <span>Est. Payout:</span>
          <span className="text-foreground">0.00000000</span>
        </div>
        <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">
          Register to Bet
        </Button>
      </div>
    </aside>
  );
};

export default BetSlip;