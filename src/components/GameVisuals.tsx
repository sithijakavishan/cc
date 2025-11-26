"use client";

import React from 'react';
import { Bomb, Gem, WalletCards, Play, Rocket, TrendingUp, Circle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface GameVisualsProps {
  gameId: string;
}

const GameVisuals = ({ gameId }: GameVisualsProps) => {
  // Muted background icons, positioned above the gradient but below the text overlay
  const baseIconClasses = "absolute opacity-20 z-10"; 

  switch (gameId) {
    case 'blackjack':
      return (
        <>
          <WalletCards className={cn(baseIconClasses, "h-24 w-24 top-4 left-4 rotate-12 text-white")} />
          <div className={cn(baseIconClasses, "w-16 h-24 bg-white/10 rounded-md border border-white/20 flex items-center justify-center text-4xl font-bold text-white top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-6")}>A</div>
          <div className={cn(baseIconClasses, "w-16 h-24 bg-white/10 rounded-md border border-white/20 flex items-center justify-center text-4xl font-bold text-white bottom-4 right-4 rotate-6")}>K</div>
        </>
      );
    case 'mines':
      return (
        <>
          <Bomb className={cn(baseIconClasses, "h-24 w-24 top-4 left-4 rotate-12 text-red-400")} />
          <Gem className={cn(baseIconClasses, "h-20 w-20 bottom-4 right-4 -rotate-12 text-yellow-300")} />
          <Bomb className={cn(baseIconClasses, "h-16 w-16 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-6 text-red-400")} />
        </>
      );
    case 'baccarat':
      return (
        <>
          <Gem className={cn(baseIconClasses, "h-24 w-24 top-4 left-4 rotate-12 text-purple-300")} />
          <div className={cn(baseIconClasses, "w-16 h-24 bg-white/10 rounded-md border border-white/20 flex items-center justify-center text-4xl font-bold text-white top-1/2 left-1/4 -translate-x-1/2 -translate-y-1/2 -rotate-6")}>9</div>
          <div className={cn(baseIconClasses, "w-16 h-24 bg-white/10 rounded-md border border-white/20 flex items-center justify-center text-4xl font-bold text-white top-1/2 right-1/4 -translate-x-1/2 -translate-y-1/2 rotate-6")}>0</div>
        </>
      );
    case 'plinko':
      return (
        <>
          <Play className={cn(baseIconClasses, "h-24 w-24 top-4 left-4 rotate-12 text-blue-400")} />
          <Circle className={cn(baseIconClasses, "h-16 w-16 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white")} />
          {/* Simple pegs */}
          <Circle className={cn(baseIconClasses, "h-4 w-4 top-1/4 right-1/4 text-white")} />
          <Circle className={cn(baseIconClasses, "h-4 w-4 bottom-1/4 left-1/4 text-white")} />
        </>
      );
    case 'crash':
      return (
        <>
          <TrendingUp className={cn(baseIconClasses, "h-24 w-24 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-45 text-green-400")} />
          <Rocket className={cn(baseIconClasses, "h-16 w-16 bottom-4 right-4 -rotate-12 text-blue-400")} />
        </>
      );
    default:
      return null;
  }
};

export default GameVisuals;