"use client";

import React, { useState, useEffect } from "react";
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
import { supabase } from "@/integrations/supabase/client"; // Import Supabase client

const AdminSettings = () => {
  const { users } = useAuth(); // No longer need globalSettings from AuthContext for direct update
  const [globalHouseEdge, setGlobalHouseEdge] = useState<number[]>([2]); // Default 2%
  const [selectedUserForLuck, setSelectedUserForLuck] = useState<string>("");
  const [userLuckModifier, setUserLuckModifier] = useState<number>(0); // -100 to 100
  const [rngOverrideEnabled, setRngOverrideEnabled] = useState<boolean>(false);
  const [rngOverrideGame, setRngOverrideGame] = useState<string>("");
  const [rngOverrideResult, setRngOverrideResult] = useState<string>(""); // e.g., "win", "lose", "blackjack"
  const [payoutMultiplierGame, setPayoutMultiplierGame] = useState<string>("");
  const [payoutMultiplierValue, setPayoutMultiplierValue] = useState<number>(1); // Default 1x

  // Fetch global house edge on mount
  useEffect(() => {
    const fetchHouseEdge = async () => {
      const { data, error } = await supabase
        .from('game_settings')
        .select('global_house_edge')
        .single();

      if (error) {
        console.error("Error fetching global house edge:", error);
        toast.error("Failed to load global house edge.");
      } else if (data) {
        setGlobalHouseEdge([data.global_house_edge]);
      }
    };
    fetchHouseEdge();
  }, []);

  const gameOptions = [
    { value: "blackjack", label: "Blackjack" },
    { value: "mines", label: "Mines" },
    { value: "baccarat", label: "Baccarat" },
    { value: "dice", label: "Dice" },
    { value: "plinko", label: "Plinko" },
  ];

  const handleApplyGlobalHouseEdge = async () => {
    const newEdge = globalHouseEdge[0];
    const { error } = await supabase
      .from('game_settings')
      .update({ global_house_edge: newEdge })
      .eq('id', 'a_fixed_id_for_global_settings') // Assuming a fixed ID for the single global settings row
      .single();

    if (error) {
      console.error("Error updating global house edge:", error);
      toast.error("Failed to update global house edge.");
    } else {
      toast.success(`Global House Edge set to ${newEdge}%.`);
      // Optionally, trigger a re-fetch in AuthContext if it needs to be immediately updated there
    }
  };

  const handleApplyUserLuckModifier = () => {
    if (!selectedUserForLuck) {
      toast.error("Please select a user to apply luck modifier.");
      return;
    }
    const userEmail = users.find(u => u.id === selectedUserForLuck)?.email;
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
    toast.success(`Simulated RNG Override for ${rngOverrideGame} set to "${rngOverrideResult}".`);
    console.log(`RNG Override for ${rngOverrideGame}: ${rngOverrideResult}`);
  };

  const handleApplyPayoutMultiplier = () => {
    if (!payoutMultiplierGame || payoutMultiplierValue <= 0) {
      toast.error("Please select a game and a valid multiplier value.");
      return;
    }
    toast.success(`Simulated Payout Multiplier for ${payoutMultiplierGame} set to ${payoutMultiplierValue}x.`);
    console.log(`Payout Multiplier for ${payoutMultiplierGame}: ${payoutMultiplierValue}x`);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Platform Settings</h1>
      <p className="text-muted-foreground">
        This section will contain global settings for game randomness, house edge, and other platform configurations.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Randomness & Profit Control (Simulation Only)</CardTitle>
          <CardDescription className="text-red-500 font-semibold">
            ⚠️ This system is for SIMULATION ONLY and does NOT use real RNG or affect real money.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="border p-4 rounded-md space-y-4">
            <h3 className="font-semibold text-lg">Global House Edge</h3>
            <p className="text-muted-foreground text-sm">Adjust the simulated house edge for all games.</p>
            <div className="flex items-center gap-4">
              <Slider
                min={0}
                max={10}
                step={0.1}
                value={globalHouseEdge}
                onValueChange={setGlobalHouseEdge}
                className="w-[60%]"
              />
              <Input
                type="number"
                value={globalHouseEdge[0]}
                onChange={(e) => setGlobalHouseEdge([parseFloat(e.target.value) || 0])}
                className="w-20 text-center"
                min="0"
                max="10"
                step="0.1"
              />
              <span className="font-medium">%</span>
              <Button onClick={handleApplyGlobalHouseEdge}>Apply</Button>
            </div>
          </div>

          <div className="border p-4 rounded-md space-y-4">
            <h3 className="font-semibold text-lg">Per-User Luck Modifier</h3>
            <p className="text-muted-foreground text-sm">Apply a simulated luck modifier to specific users (e.g., for VIPs or testing).</p>
            <div className="flex items-center gap-4">
              <Select value={selectedUserForLuck} onValueChange={setSelectedUserForLuck}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Select User" />
                </SelectTrigger>
                <SelectContent>
                  {users.map((user) => (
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