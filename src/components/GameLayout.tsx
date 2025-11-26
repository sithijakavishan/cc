"use client";

import React from "react";
import { Outlet } from "react-router-dom";
import MainSidebar from "./MainSidebar"; // Assuming MainSidebar is still used for general navigation
import GameControlsSidebar from "./GameControlsSidebar"; // The new game-specific sidebar
import { MadeWithDyad } from "./made-with-dyad";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { Search } from "lucide-react";

interface GameLayoutProps {
  // Props to pass to GameControlsSidebar
  betAmount: number;
  setBetAmount: (amount: number) => void;
  onPlaceBet: () => void;
  gameState: "betting" | "dealing" | "playing" | "gameOver";
  currentBetOn?: "player" | "banker" | "tie" | null;
  onUndoBet?: () => void;
  onClearBets?: () => void;
  totalBet?: number;
}

const GameLayout = ({
  betAmount,
  setBetAmount,
  onPlaceBet,
  gameState,
  currentBetOn,
  onUndoBet,
  onClearBets,
  totalBet,
}: GameLayoutProps) => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Main Navigation Sidebar (if needed, otherwise remove) */}
      {/* For this specific design, the image implies a game-specific sidebar, not the main site nav.
          So, I'll remove MainSidebar here and only use GameControlsSidebar.
          If the user wants the main site nav AND game controls, we'd need a different structure. */}
      {/* <MainSidebar /> */}

      {/* Game Controls Sidebar */}
      <GameControlsSidebar
        betAmount={betAmount}
        setBetAmount={setBetAmount}
        onPlaceBet={onPlaceBet}
        gameState={gameState}
        currentBetOn={currentBetOn}
        onUndoBet={onUndoBet}
        onClearBets={onClearBets}
        totalBet={totalBet}
      />

      <div className="flex flex-col flex-grow">
        {/* Top bar for search, sign in/register */}
        <header className="flex items-center justify-end p-4 bg-card border-b border-border shadow-custom-light">
          <div className="flex items-center space-x-2">
            {!user ? (
              <>
                <Button variant="outline" className="bg-transparent border-border text-foreground hover:bg-secondary">Sign In</Button>
              </>
            ) : (
              <span className="text-muted-foreground text-sm">Welcome, {user.email.split('@')[0]}!</span>
            )}
          </div>
        </header>

        <main className="flex-grow p-6 overflow-y-auto bg-background">
          <Outlet /> {/* This will render the specific game component */}
        </main>

        <footer className="bg-card text-muted-foreground p-4 text-center text-sm border-t border-border shadow-custom-light">
          <p className="mb-2">
            This is a simulation for entertainment and testing. No real value. Not a gambling site.
          </p>
          <MadeWithDyad />
        </footer>
      </div>
    </div>
  );
};

export default GameLayout;