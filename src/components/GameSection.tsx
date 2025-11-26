"use client";

import React from "react";
import GameCard from "./GameCard";
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

interface GameSectionProps {
  title: string;
  games: Array<{
    id: string;
    name: string;
    // Removed 'image' property as it's no longer used for display
    players: string;
    path: string;
    gradient: string; // Made gradient required
  }>;
  link?: string; // Optional link to view all games in this section
}

const GameSection = ({ title, games, link }: GameSectionProps) => {
  return (
    <section className="mb-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-foreground">{title}</h2>
        {link && (
          <Link to={link} className="flex items-center text-sm text-primary hover:text-primary/90 transition-colors">
            View All <ChevronRight className="h-4 w-4 ml-1" />
          </Link>
        )}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        {games.map((game) => (
          <GameCard key={game.id} game={game} />
        ))}
      </div>
    </section>
  );
};

export default GameSection;