"use client";

import React from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { Users } from "lucide-react"; // Import Users icon
import GameResetPanel from "@/components/GameResetPanel";

const AdminDashboard = () => {
  const { users, betsLog } = useAuth();

  const totalUsers = users.length;
  const totalBalance = users.reduce((sum, user) => sum + user.balance, 0);
  const adminUsers = users.filter(user => user.role === "admin").length;
  const playerUsers = users.filter(user => user.role === "player").length;

  // Calculate house metrics
  const totalBetsPlaced = betsLog.reduce((sum, bet) => sum + bet.betAmount, 0);
  const totalPayouts = betsLog.reduce((sum, bet) => sum + bet.payout, 0);
  const houseProfit = totalBetsPlaced - totalPayouts;
  const houseRatio = totalBetsPlaced > 0 ? ((houseProfit / totalBetsPlaced) * 100).toFixed(2) : "0.00";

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
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <GameResetPanel />
      </div>
    </div>
  );
};

export default AdminDashboard;