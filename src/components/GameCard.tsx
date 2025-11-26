"use client";

import React from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Users } from "lucide-react";

interface GameCardProps {
  game: {
    id: string;
    name: string;
    image: string;
    players: string;
    path: string;
    gradient?: string; // Optional for background gradient
  };
}

const GameCard = ({ game }: GameCardProps) => {
  return (
    <Link to={game.path} className="block">
      <div className={cn(
        "relative rounded-lg overflow-hidden shadow-lg transition-all duration-300 ease-in-out",
        "bg-gray-800 border border-gray-700 hover:border-green-500 hover:shadow-xl",
        "transform hover:-translate-y-1"
      )}>
        {/* Game Image or Gradient Placeholder */}
        <div className={cn(
          "w-full h-36 flex items-center justify-center",
          game.gradient ? `bg-gradient-to-br ${game.gradient}` : "bg-gray-700"
        )}>
          {game.image === "/placeholder.svg" ? (
            <span className="text-white text-xl font-bold opacity-70">{game.name}</span>
          ) : (
            <img src={game.image} alt={game.name} className="w-full h-full object-cover" />
          )}
        </div>

        {/* Game Info */}
        <div className="p-3">
          <h3 className="text-base font-semibold text-white truncate">{game.name}</h3>
          <div className="flex items-center text-xs text-gray-400 mt-1">
            <Users className="h-3 w-3 mr-1 text-green-400" />
            <span>{game.players}</span>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default GameCard;