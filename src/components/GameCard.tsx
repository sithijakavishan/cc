"use client";

import React, { useState } from "react";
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
  };
}

const GameCard = ({ game }: GameCardProps) => {
  const [imageError, setImageError] = useState(false);

  const handleImageError = () => {
    setImageError(true);
  };

  return (
    <Link to={game.path} className="block">
      <div className={cn(
        "relative w-full h-48 rounded-lg overflow-hidden shadow-lg transition-all duration-300 ease-in-out",
        "bg-card border border-border hover:border-primary hover:shadow-xl",
        "transform hover:-translate-y-1"
      )}>
        {/* Game Image Background */}
        {!imageError && game.image ? (
          <img
            src={game.image}
            alt={game.name}
            className="absolute inset-0 object-cover w-full h-full"
            onError={handleImageError}
          />
        ) : (
          // Fallback if image fails or is not provided
          <div className="absolute inset-0 flex items-center justify-center bg-secondary">
            <span className="text-foreground text-xl font-bold opacity-70">{game.name}</span>
          </div>
        )}

        {/* Dark Overlay for Text Readability */}
        <div className="absolute inset-0 bg-black/30"></div>

        {/* Game Info Overlay */}
        <div className="absolute inset-0 flex flex-col justify-end p-3 text-white">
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