"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";

const BetSlip = () => {
  return (
    <aside className="w-72 bg-gray-900 text-gray-300 p-4 border-l border-gray-800 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white">Bet Slip</h2>
        <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white" disabled>
          <Trash2 className="h-4 w-4 mr-1" /> Clear All
        </Button>
      </div>

      <div className="flex-grow flex items-center justify-center text-center text-gray-500 text-sm">
        <p>Bet Slip is Empty<br />Start Betting Now!</p>
      </div>

      <div className="mt-auto pt-4 border-t border-gray-800 space-y-3">
        <div className="flex justify-between text-sm">
          <span>Total Stake:</span>
          <span className="text-white">0.00000000 <span className="text-gray-500">(static)</span></span>
        </div>
        <div className="flex justify-between text-sm">
          <span>Est. Payout:</span>
          <span className="text-white">0.00000000 <span className="text-gray-500">(static)</span></span>
        </div>
        <Button className="w-full bg-green-600 hover:bg-green-700 text-white" disabled>
          Register to Bet
        </Button>
      </div>
    </aside>
  );
};

export default BetSlip;