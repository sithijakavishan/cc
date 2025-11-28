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
  isRevealing?: boolean; // New prop for flip animation
}

const CardDisplay = ({ card, hidden = false, highlighted = false, className, style, isRevealing = false }: CardDisplayProps) => {
  const isRedSuit = card.suit === "♥" || card.suit === "♦";

  return (
    <div
      className={cn(
        "relative w-14 h-20 md:w-16 md:h-24 lg:w-18 lg:h-26 bg-white rounded-lg shadow-md flex flex-col items-center justify-center text-sm md:text-base lg:text-lg font-bold border-2 border-neon-border", // Changed bg-card to bg-white
        hidden && !isRevealing && "card-back-pattern", // Apply back pattern only if truly hidden and not revealing
        highlighted && "border-neon-border ring-2 ring-neon-border", // Neon border when highlighted
        isRevealing && "animate-flip-in-y", // Apply flip animation when revealing
        className
      )}
      style={style} // Apply passed style, removed color attribute
    >
      {(!hidden || isRevealing) ? ( // Render content if not hidden OR if it's revealing (to show during flip)
        <>
          <span className={cn("absolute top-1 left-1", isRedSuit ? "text-red-500" : "text-black")}>{card.rank}</span>
          <span className={cn("absolute bottom-1 right-1 transform rotate-180", isRedSuit ? "text-red-500" : "text-black")}>{card.rank}</span>
          <span className={cn("text-xl md:text-2xl lg:text-3xl", isRedSuit ? "text-red-500" : "text-black")}>{card.suit}</span>
        </>
      ) : null}
    </div>
  );
};

export default CardDisplay;