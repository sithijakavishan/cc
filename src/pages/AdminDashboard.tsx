"use client";

import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { Users, Trash2 } from "lucide-react"; // Import Users icon
import GameResetPanel from "@/components/GameResetPanel";

const AdminDashboard = () => {
  const { users, betsLog, clearBetsLog, globalSettings } = useAuth();

  const handleClearStats = () => {
    if (window.confirm("Are you sure you want to clear all bet statistics? This action cannot be undone.")) {
      clearBetsLog();
    }
  };

  const totalUsers = users.length;
  const totalBalance = users.reduce((sum, user) => sum + user.balance, 0);
  const adminUsers = users.filter(user => user.role === "admin").length;
  const playerUsers = users.filter(user => user.role === "player").length;

  // Calculate house metrics
  const totalBetsPlaced = betsLog.reduce((sum, bet) => sum + bet.betAmount, 0);
  const totalPayouts = betsLog.reduce((sum, bet) => sum + bet.payout, 0);
  const houseProfit = totalBetsPlaced - totalPayouts;
  const houseRatio = totalBetsPlaced > 0 ? ((houseProfit / totalBetsPlaced) * 100).toFixed(2) : "0.00";
  
  // Calculate global house edge earnings
  const globalHouseEdgeEarnings = totalBetsPlaced * (globalSettings.globalHouseEdge / 100);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Admin Dashboard</h1>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalUsers}</div>
            <p className="text-xs text-muted-foreground">
              {adminUsers} Admins, {playerUsers} Players
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Funds in Circulation</CardTitle>
            <span className="text-muted-foreground">💰</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalBalance.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Across all user accounts
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Bets Placed</CardTitle>
            <span className="text-muted-foreground">🎲</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalBetsPlaced.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {betsLog.length} total bets
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Payouts</CardTitle>
            <span className="text-muted-foreground">🏆</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalPayouts.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Distributed to players
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">House Profit/Loss</CardTitle>
            <span className={houseProfit >= 0 ? "text-green-500" : "text-red-500"}>
              {houseProfit >= 0 ? "📈" : "📉"}
            </span>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${houseProfit >= 0 ? "text-green-500" : "text-red-500"}`}>
              ${houseProfit.toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground">
              {houseRatio}% margin
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Global House Edge Earnings</CardTitle>
            <span className="text-blue-400">🏛️</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-400">
              ${globalHouseEdgeEarnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <p className="text-xs text-muted-foreground">
              {globalSettings.globalHouseEdge}% of ${totalBetsPlaced.toLocaleString()}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <GameResetPanel />
        <Card className="bg-red-950 border-red-800">
          <CardHeader>
            <CardTitle className="text-red-400">Danger Zone</CardTitle>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={handleClearStats}
              className="w-full bg-red-600 hover:bg-red-700 text-white"
              variant="destructive"
            >
              <Trash2 className="mr-2 h-4 w-4" /> Clear All Statistics
            </Button>
            <p className="text-xs text-red-300 mt-2">
              Clears all bet logs and resets house profit/loss metrics.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;