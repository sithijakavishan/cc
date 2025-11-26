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
  const isRedSuit = card.suit === "♥" || card.suit === "♦";

  return (
    <div
      className={cn(
        "relative w-14 h-20 md:w-16 md:h-24 lg:w-18 lg:h-26 bg-white rounded-lg shadow-md flex flex-col items-center justify-center text-sm md:text-base lg:text-lg font-bold border-2 border-gray-300", // Smaller card size and text
        hidden && "card-back-pattern",
        highlighted && "border-green-500 ring-2 ring-green-500", // Green border when highlighted
        className
      )}
      style={{
        color: isRedSuit ? "red" : "black",
        ...style
      }}
    >
      {!hidden ? (
        <>
          <span className="absolute top-1 left-1">{card.rank}</span>
          <span className="absolute bottom-1 right-1 transform rotate-180">{card.rank}</span>
          <span className="text-xl md:text-2xl lg:text-3xl">{card.suit}</span> {/* Smaller suit text */}
        </>
      ) : null}
    </div>
  );
};

export default CardDisplay;