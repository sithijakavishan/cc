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
  const isRedSuit = card.suit === "♥" || card.suit === "♦"; // Fixed: Added closing double quote

  return (
    <div
      className={cn(
        "relative w-16 h-24 md:w-20 md:h-28 lg:w-24 lg:h-32 bg-white rounded-lg shadow-md flex flex-col items-center justify-center text-lg md:text-xl lg:text-2xl font-bold border-2 border-gray-300",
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
          <span className="text-3xl md:text-4xl lg:text-5xl">{card.suit}</span>
        </>
      ) : null}
    </div>
  );
};

export default CardDisplay;