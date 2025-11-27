"use client";

import React from 'react';
import { cn } from '@/lib/utils';

interface GameCard {
  suit: string;
  rank: string;
  value: number;
}

interface CardDisplayProps {
  card: GameCard;
  hidden?: boolean;
  highlighted?: boolean; // New prop for green border
  className?: string;
  style?: React.CSSProperties;
}

const CardDisplay = ({ card, hidden = false, highlighted = false, className, style }: CardDisplayProps) => {
  // Removed isRedSuit logic as all cards will be neon colored

  return (
    <div
      className={cn(
        "relative w-14 h-20 md:w-16 md:h-24 lg:w-18 lg:h-26 bg-card rounded-lg shadow-md flex flex-col items-center justify-center text-sm md:text-base lg:text-lg font-bold border-2 border-neon-border", // Dark background, neon border
        hidden && "card-back-pattern",
        highlighted && "border-neon-border ring-2 ring-neon-border", // Neon border when highlighted
        className
      )}
      style={style} // Apply passed style, removed color attribute
    >
      {!hidden ? (
        <>
          <span className="absolute top-1 left-1 text-neon-text">{card.rank}</span>
          <span className="absolute bottom-1 right-1 transform rotate-180 text-neon-text">{card.rank}</span>
          <span className="text-xl md:text-2xl lg:text-3xl text-neon-text">{card.suit}</span> {/* Neon suit text */}
        </>
      ) : null}
    </div>
  );
};

export default CardDisplay;