"use client";

import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

const AdminSettings = () => {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Platform Settings</h1>
      <p className="text-muted-foreground">
        This section will contain global settings for game randomness, house edge, and other platform configurations.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Randomness & Profit Control (Simulation Only)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-red-500 font-semibold mb-4">
            ⚠️ This system is for SIMULATION ONLY and does NOT use real RNG or affect real money.
          </p>
          <div className="space-y-4">
            {/* Placeholder for Global House Edge Slider */}
            <div className="border p-4 rounded-md">
              <h3 className="font-semibold mb-2">Global House Edge</h3>
              <p className="text-muted-foreground text-sm">Adjust the simulated house edge for all games.</p>
              {/* Slider component will go here */}
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-md flex items-center justify-center mt-2">
                <span className="text-sm text-muted-foreground">Slider Placeholder</span>
              </div>
            </div>

            {/* Placeholder for Per-User Luck Modifier */}
            <div className="border p-4 rounded-md">
              <h3 className="font-semibold mb-2">Per-User Luck Modifier</h3>
              <p className="text-muted-foreground text-sm">Apply a simulated luck modifier to specific users (e.g., for VIPs or testing).</p>
              {/* User search and modifier input will go here */}
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-md flex items-center justify-center mt-2">
                <span className="text-sm text-muted-foreground">User Search & Modifier Placeholder</span>
              </div>
            </div>

            {/* Placeholder for RNG Seed Override Mode */}
            <div className="border p-4 rounded-md">
              <h3 className="font-semibold mb-2">RNG Seed Override Mode</h3>
              <p className="text-muted-foreground text-sm">For testing purposes: force win/loss on the next round for a specific game. (Audit-logged!)</p>
              {/* Toggle and input for seed/result will go here */}
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-md flex items-center justify-center mt-2">
                <span className="text-sm text-muted-foreground">RNG Override Placeholder</span>
              </div>
            </div>

            {/* Placeholder for Payout Multiplier Cap/Boost */}
            <div className="border p-4 rounded-md">
              <h3 className="font-semibold mb-2">Payout Multiplier Cap/Boost</h3>
              <p className="text-muted-foreground text-sm">Adjust maximum payouts for promotional events or specific games.</p>
              {/* Game selection and multiplier input will go here */}
              <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-md flex items-center justify-center mt-2">
                <span className="text-sm text-muted-foreground">Payout Modifier Placeholder</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* More settings can be added here */}
    </div>
  );
};

export default AdminSettings;