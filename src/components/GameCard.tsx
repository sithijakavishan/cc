"use client";

import React from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Users } from "lucide-react";
import GameVisuals from './GameVisuals'; // Import the new GameVisuals component

interface GameCardProps {
  game: {
    id: string;
    name: string;
    // Removed 'image' property as it's no longer used for display
    players: string;
    path: string;
    gradient: string; // Added gradient property
  };
}

const GameCard = ({ game }: GameCardProps) => {
  return (
    <Link to={game.path} className="block">
      <div className={cn(
        "relative w-full h-48 rounded-lg overflow-hidden transition-all duration-300 ease-in-out",
        "bg-card border border-border hover:border-primary shadow-custom-medium hover:shadow-custom-dark",
        "transform hover:-translate-y-1"
      )}>
        {/* Game Gradient Background (lowest layer) */}
        <div className={cn("absolute inset-0 bg-gradient-to-br", game.gradient)}></div>

        {/* Game Visuals (playing cards, chips, etc. - middle layer) */}
        <GameVisuals gameId={game.id} />

        {/* Dark Overlay for Text Readability (above visuals, below text) */}
        <div className="absolute inset-0 bg-black/30 z-20"></div>

        {/* Game Info Overlay (highest layer) */}
        <div className="absolute inset-0 flex flex-col justify-end p-3 text-white z-30">
          <h3 className="text-xl font-bold uppercase leading-tight">{game.name}</h3>
          <p className="text-xs font-medium text-gray-300 mt-1">STAKE ORIGINALS</p>
          <div className="flex items-center text-xs text-gray-300 mt-2">
            <span className="h-2 w-2 rounded-full bg-green-500 mr-1"></span>
            <span>{game.players}</span>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default GameCard;