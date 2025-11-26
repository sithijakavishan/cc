import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { stakeOriginals, slotsGames, providers } from "@/data/games"; // Import game data

const Index = () => {
  const [activeTab, setActiveTab] = useState("lobby"); // State for main content tabs

  return (
    <div className="min-h-full flex flex-col">
      {/* Main Content Tabs */}
      <div className="flex items-center space-x-4 border-b border-border pb-4 mb-6">
        <Button
          variant="ghost"
          className={cn(
            "text-lg font-semibold px-4 py-2",
            activeTab === "lobby" ? "text-foreground border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"
          )}
          onClick={() => setActiveTab("lobby")}
        >
          Lobby
        </Button>
        {/* Removed Stake Originals and Slots tabs */}
      </div>

      {/* Tab Content */}
      {activeTab === "lobby" && (
        <div className="space-y-8">
          {/* Removed GameSection for Stake Originals */}
          <h2 className="text-2xl font-bold text-foreground mb-4">Welcome to Stake Originals</h2>
          <p className="text-muted-foreground">Explore our exclusive collection of casino games.</p>
          <Link to="/games">
            <Button className="mt-4 bg-primary hover:bg-primary/90 text-primary-foreground">View All Games</Button>
          </Link>
        </div>
      )}

      {activeTab === "stake-originals" && (
        <div className="space-y-8">
          {/* Removed GameSection for All Stake Originals */}
        </div>
      )}

      {activeTab === "slots" && (
        <div className="space-y-8">
          {/* Removed GameSection for All Slots */}
          {/* Removed ProviderLogos */}
        </div>
      )}
    </div>
  );
};

export default Index;