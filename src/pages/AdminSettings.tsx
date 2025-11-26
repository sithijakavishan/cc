"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface UserProfile {
  id: string;
  email: string;
  role: "player" | "admin";
  balance: number;
  status: "active" | "banned";
}

interface GameSetting {
  id: string;
  name: string;
  house_edge: number;
  min_bet: number;
  max_bet: number;
}

// New interface for the raw data returned from Supabase with joined email
interface RawProfileData {
  id: string;
  role: "player" | "admin";
  balance: number;
  status: "active" | "banned";
  email: { email: string }[] | null; // Changed to array of objects
}

const AdminSettings = () => {
  const { user: currentUser, loading: authLoading, fetchGameSettings, gameSettings } = useAuth();
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [fetchingUsers, setFetchingUsers] = useState(true);

  const [selectedGameId, setSelectedGameId] = useState<string>("");
  const [currentHouseEdge, setCurrentHouseEdge] = useState<number[]>([2]);
  const [currentMinBet, setCurrentMinBet] = useState<number>(1);
  const [currentMaxBet, setCurrentMaxBet] = useState<number>(1000);

  const [selectedUserForLuck, setSelectedUserForLuck] = useState<string>("");
  const [userLuckModifier, setUserLuckModifier] = useState<number>(0);
  const [rngOverrideEnabled, setRngOverrideEnabled] = useState<boolean>(false);
  const [rngOverrideGame, setRngOverrideGame] = useState<string>("");
  const [rngOverrideResult, setRngOverrideResult] = useState<string>("");
  const [payoutMultiplierGame, setPayoutMultiplierGame] = useState<string>("");
  const [payoutMultiplierValue, setPayoutMultiplierValue] = useState<number>(1);

  const fetchAllUsers = useCallback(async () => {
    setFetchingUsers(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("id, email:auth_users(email), role, balance, status")
      .returns<RawProfileData[]>(); // Explicitly type the returned data

    if (error) {
      console.error("Error fetching all users:", error);
      toast.error("Failed to load all user data for settings.");
      setAllUsers([]);
    } else if (data) {
      const usersWithEmail: UserProfile[] = data.map(profile => ({
        id: profile.id,
        email: profile.email?.[0]?.email || "N/A", // Access .email property from array
        role: profile.role,
        balance: profile.balance,
        status: profile.status,
      }));
      setAllUsers(usersWithEmail);
    }
    setFetchingUsers(false);
  }, []);

  useEffect(() => {
    if (!authLoading && currentUser && currentUser.role === "admin") {
      fetchAllUsers();
      fetchGameSettings(); // Ensure game settings are fetched
    }
  }, [authLoading, currentUser, fetchAllUsers, fetchGameSettings]);

  useEffect(() => {
    if (gameSettings.length > 0 && !selectedGameId) {
      setSelectedGameId(gameSettings[0].id); // Select the first game by default
    }
  }, [gameSettings, selectedGameId]);

  useEffect(() => {
    const selectedGame = gameSettings.find(g => g.id === selectedGameId);
    if (selectedGame) {
      setCurrentHouseEdge([selectedGame.house_edge]);
      setCurrentMinBet(selectedGame.min_bet);
      setCurrentMaxBet(selectedGame.max_bet);
    }
  }, [selectedGameId, gameSettings]);

  const gameOptions = gameSettings.map(game => ({
    value: game.id,
    label: game.name.charAt(0).toUpperCase() + game.name.slice(1),
    name: game.name,
  }));

  const handleUpdateGameSettings = async () => {
    if (!selectedGameId) {
      toast.error("Please select a game to update settings.");
      return;
    }

    const { error } = await supabase
      .from("games")
      .update({
        house_edge: currentHouseEdge[0],
        min_bet: currentMinBet,
        max_bet: currentMaxBet,
      })
      .eq("id", selectedGameId);

    if (error) {
      toast.error(`Failed to update game settings: ${error.message}`);
    } else {
      toast.success(`Settings for ${gameSettings.find(g => g.id === selectedGameId)?.name} updated successfully.`);
      fetchGameSettings(); // Refresh settings in AuthContext
    }
  };

  const handleApplyUserLuckModifier = () => {
    if (!selectedUserForLuck) {
      toast.error("Please select a user to apply luck modifier.");
      return;
    }
    const userEmail = allUsers.find(u => u.id === selectedUserForLuck)?.email;
    toast.success(`Simulated Luck Modifier of ${userLuckModifier}% applied to ${userEmail}.`);
    console.log(`Applying Luck Modifier ${userLuckModifier}% to user ${selectedUserForLuck}`);
  };

  const handleApplyRngOverride = () => {
    if (!rngOverrideEnabled) {
      toast.error("RNG Override Mode is not enabled.");
      return;
    }
    if (!rngOverrideGame || !rngOverrideResult) {
      toast.error("Please select a game and result for RNG override.");
      return;
    }
    toast.success(`Simulated RNG Override for ${gameOptions.find(g => g.value === rngOverrideGame)?.label} set to "${rngOverrideResult}".`);
    console.log(`RNG Override for ${rngOverrideGame}: ${rngOverrideResult}`);
  };

  const handleApplyPayoutMultiplier = () => {
    if (!payoutMultiplierGame || payoutMultiplierValue <= 0) {
      toast.error("Please select a game and a valid multiplier value.");
      return;
    }
    toast.success(`Simulated Payout Multiplier for ${gameOptions.find(g => g.value === payoutMultiplierGame)?.label} set to ${payoutMultiplierValue}x.`);
    console.log(`Payout Multiplier for ${payoutMultiplierGame}: ${payoutMultiplierValue}x`);
  };

  if (authLoading || fetchingUsers) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Platform Settings</h1>
        <p>Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Platform Settings</h1>
      <p className="text-muted-foreground">
        This section allows configuration of game randomness, house edge, and other platform settings.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Game Configuration</CardTitle>
          <CardDescription>
            Adjust settings for individual games.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-4">
            <Label htmlFor="select-game">Select Game</Label>
            <Select value={selectedGameId} onValueChange={setSelectedGameId}>
              <SelectTrigger id="select-game" className="w-[180px]">
                <SelectValue placeholder="Select a game" />
              </SelectTrigger>
              <SelectContent>
                {gameOptions.map((game) => (
                  <SelectItem key={game.value} value={game.value}>
                    {game.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedGameId && (
            <div className="border p-4 rounded-md space-y-4">
              <h3 className="font-semibold text-lg">{gameOptions.find(g => g.value === selectedGameId)?.label} Settings</h3>

              {/* House Edge Slider */}
              <div className="space-y-2">
                <Label htmlFor="house-edge">House Edge ({currentHouseEdge[0].toFixed(1)}%)</Label>
                <div className="flex items-center gap-4">
                  <Slider
                    id="house-edge"
                    min={0}
                    max={10}
                    step={0.1}
                    value={currentHouseEdge}
                    onValueChange={setCurrentHouseEdge}
                    className="w-[60%]"
                  />
                  <Input
                    type="number"
                    value={currentHouseEdge[0]}
                    onChange={(e) => setCurrentHouseEdge([parseFloat(e.target.value) || 0])}
                    className="w-20 text-center"
                    min="0"
                    max="10"
                    step="0.1"
                  />
                  <span className="font-medium">%</span>
                </div>
              </div>

              {/* Min Bet */}
              <div className="space-y-2">
                <Label htmlFor="min-bet">Minimum Bet ($FUN)</Label>
                <Input
                  id="min-bet"
                  type="number"
                  value={currentMinBet}
                  onChange={(e) => setCurrentMinBet(parseFloat(e.target.value) || 0)}
                  min="0"
                  step="0.1"
                  className="w-40"
                />
              </div>

              {/* Max Bet */}
              <div className="space-y-2">
                <Label htmlFor="max-bet">Maximum Bet ($FUN)</Label>
                <Input
                  id="max-bet"
                  type="number"
                  value={currentMaxBet}
                  onChange={(e) => setCurrentMaxBet(parseFloat(e.target.value) || 0)}
                  min="0"
                  step="0.1"
                  className="w-40"
                />
              </div>

              <Button onClick={handleUpdateGameSettings}>Apply Game Settings</Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Randomness & Profit Control (Simulation Only)</CardTitle>
          <CardDescription className="text-red-500 font-semibold">
            ⚠️ This system is for SIMULATION ONLY and does NOT use real RNG or affect real money.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Per-User Luck Modifier */}
          <div className="border p-4 rounded-md space-y-4">
            <h3 className="font-semibold text-lg">Per-User Luck Modifier</h3>
            <p className="text-muted-foreground text-sm">Apply a simulated luck modifier to specific users (e.g., for VIPs or testing).</p>
            <div className="flex items-center gap-4">
              <Select value={selectedUserForLuck} onValueChange={setSelectedUserForLuck}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select User" />
                </SelectTrigger>
                <SelectContent>
                  {allUsers.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.email} ({user.role})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="number"
                placeholder="Modifier (-100 to 100)"
                value={userLuckModifier}
                onChange={(e) => setUserLuckModifier(parseFloat(e.target.value) || 0)}
                className="w-40"
                min="-100"
                max="100"
              />
              <span className="font-medium">%</span>
              <Button onClick={handleApplyUserLuckModifier} disabled={!selectedUserForLuck}>Apply</Button>
            </div>
          </div>

          {/* RNG Seed Override Mode */}
          <div className="border p-4 rounded-md space-y-4">
            <h3 className="font-semibold text-lg">RNG Seed Override Mode</h3>
            <p className="text-muted-foreground text-sm">For testing purposes: force win/loss on the next round for a specific game. (Audit-logged!)</p>
            <div className="flex items-center gap-4">
              <Label htmlFor="rng-override-mode">Enable Override</Label>
              <Switch
                id="rng-override-mode"
                checked={rngOverrideEnabled}
                onCheckedChange={setRngOverrideEnabled}
              />
            </div>
            {rngOverrideEnabled && (
              <div className="flex items-center gap-4 mt-2">
                <Select value={rngOverrideGame} onValueChange={setRngOverrideGame}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Select Game" />
                  </SelectTrigger>
                  <SelectContent>
                    {gameOptions.map((game) => (
                      <SelectItem key={game.value} value={game.value}>
                        {game.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="text"
                  placeholder="Force Result (e.g., 'win', 'lose')"
                  value={rngOverrideResult}
                  onChange={(e) => setRngOverrideResult(e.target.value)}
                  className="w-60"
                />
                <Button onClick={handleApplyRngOverride} disabled={!rngOverrideGame || !rngOverrideResult}>Apply</Button>
              </div>
            )}
          </div>

          {/* Payout Multiplier Cap/Boost */}
          <div className="border p-4 rounded-md space-y-4">
            <h3 className="font-semibold text-lg">Payout Multiplier Cap/Boost</h3>
            <p className="text-muted-foreground text-sm">Adjust maximum payouts for promotional events or specific games.</p>
            <div className="flex items-center gap-4">
              <Select value={payoutMultiplierGame} onValueChange={setPayoutMultiplierGame}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select Game" />
                </SelectTrigger>
                <SelectContent>
                  {gameOptions.map((game) => (
                    <SelectItem key={game.value} value={game.value}>
                        {game.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                type="number"
                placeholder="Multiplier (e.g., 1.5)"
                value={payoutMultiplierValue}
                onChange={(e) => setPayoutMultiplierValue(parseFloat(e.target.value) || 1)}
                className="w-40"
                min="0.1"
                step="0.1"
              />
              <span className="font-medium">x</span>
              <Button onClick={handleApplyPayoutMultiplier} disabled={!payoutMultiplierGame || payoutMultiplierValue <= 0}>Apply</Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminSettings;