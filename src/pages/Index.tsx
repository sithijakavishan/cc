import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import GameSection from "@/components/GameSection";
import ProviderLogos from "@/components/ProviderLogos";
import { stakeOriginals } from "@/data/games"; // Only import stakeOriginals now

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
          <GameSection title="Stake Originals" games={stakeOriginals.slice(0, 6)} link="/games" />
          {/* Removed Slots and Providers sections */}
        </div>
      )}

      {activeTab === "stake-originals" && (
        <div className="space-y-8">
          <GameSection title="All Stake Originals" games={stakeOriginals} />
        </div>
      )}

      {activeTab === "slots" && (
        <div className="space-y-8">
          {/* Removed All Slots section */}
          {/* Removed Providers section */}
        </div>
      )}
    </div>
  );
};

export default Index;