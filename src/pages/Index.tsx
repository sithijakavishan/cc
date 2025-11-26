import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import GameSection from "@/components/GameSection";
import ProviderLogos from "@/components/ProviderLogos";
import { stakeOriginals, slotsGames, providers } from "@/data/games"; // Import game data

const Index = () => {
  const [activeTab, setActiveTab] = useState("lobby"); // State for main content tabs

  return (
    <div className="min-h-full flex flex-col">
      {/* Main Content Tabs */}
      <div className="flex items-center space-x-4 border-b border-gray-700 pb-4 mb-6">
        <Button
          variant="ghost"
          className={cn(
            "text-lg font-semibold px-4 py-2",
            activeTab === "lobby" ? "text-white border-b-2 border-green-500" : "text-gray-400 hover:text-white"
          )}
          onClick={() => setActiveTab("lobby")}
        >
          Lobby
        </Button>
        <Button
          variant="ghost"
          className={cn(
            "text-lg font-semibold px-4 py-2",
            activeTab === "stake-originals" ? "text-white border-b-2 border-green-500" : "text-gray-400 hover:text-white"
          )}
          onClick={() => setActiveTab("stake-originals")}
        >
          Stake Originals
        </Button>
        <Button
          variant="ghost"
          className={cn(
            "text-lg font-semibold px-4 py-2",
            activeTab === "slots" ? "text-white border-b-2 border-green-500" : "text-gray-400 hover:text-white"
          )}
          onClick={() => setActiveTab("slots")}
        >
          Slots
        </Button>
        {/* Add more tabs as needed */}
      </div>

      {/* Tab Content */}
      {activeTab === "lobby" && (
        <div className="space-y-8">
          <GameSection title="Stake Originals" games={stakeOriginals.slice(0, 6)} link="/games" />
          <GameSection title="Slots" games={slotsGames.slice(0, 6)} link="/games" /> {/* Link to /games */}
          <ProviderLogos providers={providers} />
        </div>
      )}

      {activeTab === "stake-originals" && (
        <div className="space-y-8">
          <GameSection title="All Stake Originals" games={stakeOriginals} />
        </div>
      )}

      {activeTab === "slots" && (
        <div className="space-y-8">
          <GameSection title="All Slots" games={slotsGames} />
          <ProviderLogos providers={providers} />
        </div>
      )}
    </div>
  );
};

export default Index;