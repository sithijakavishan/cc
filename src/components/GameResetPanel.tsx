"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

const GameResetPanel = () => {
  const { users, resetUserGames } = useAuth();
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  const handleSelectUser = (userId: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    if (selectedUserIds.length === users.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(users.map((u) => u.id));
    }
  };

  const handleResetGames = () => {
    if (selectedUserIds.length === 0) {
      toast.error("Please select at least one user to reset.");
      return;
    }

    const confirmReset = window.confirm(
      `Are you sure you want to reset all games for ${selectedUserIds.length} user(s)? This will clear active game states.`
    );

    if (confirmReset) {
      resetUserGames(selectedUserIds);
      setSelectedUserIds([]);
      toast.success(`Games reset for ${selectedUserIds.length} user(s).`);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trash2 className="h-5 w-5" />
          Reset Games
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Select players to reset their game sessions. This clears all active game states.
        </p>

        <div className="flex items-center gap-2 pb-4 border-b">
          <Checkbox
            id="select-all"
            checked={selectedUserIds.length === users.length && users.length > 0}
            onCheckedChange={handleSelectAll}
          />
          <Label htmlFor="select-all" className="cursor-pointer font-semibold">
            Select All Players ({users.filter((u) => u.role === "player").length})
          </Label>
        </div>

        <ScrollArea className="h-64 pr-4">
          <div className="space-y-3">
            {users.filter((u) => u.role === "player").length === 0 ? (
              <p className="text-center text-sm text-muted-foreground">No players found.</p>
            ) : (
              users
                .filter((u) => u.role === "player")
                .map((user) => (
                  <div key={user.id} className="flex items-center gap-2">
                    <Checkbox
                      id={`user-${user.id}`}
                      checked={selectedUserIds.includes(user.id)}
                      onCheckedChange={() => handleSelectUser(user.id)}
                    />
                    <Label
                      htmlFor={`user-${user.id}`}
                      className="cursor-pointer text-sm flex-1"
                    >
                      {user.email}
                    </Label>
                    <span className="text-xs text-muted-foreground">${user.balance.toLocaleString()}</span>
                  </div>
                ))
            )}
          </div>
        </ScrollArea>

        <Button
          onClick={handleResetGames}
          className="w-full bg-destructive hover:bg-destructive/90 text-white"
          disabled={selectedUserIds.length === 0}
        >
          Reset Games for {selectedUserIds.length} User{selectedUserIds.length !== 1 ? "s" : ""}
        </Button>
      </CardContent>
    </Card>
  );
};

export default GameResetPanel;
