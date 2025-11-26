"use client";

import React from 'react';
import { Bomb, Gem, WalletCards, Play, Rocket, TrendingUp, Circle, Sparkles, Diamond as DiamondIcon, Heart } from 'lucide-react'; // Added Heart icon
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
          {/* More distinct playing cards with suits */}
          <div className={cn(baseIconClasses, "w-20 h-28 bg-white/15 rounded-lg border border-white/20 flex flex-col items-center justify-center text-5xl font-bold text-white top-8 left-8 -rotate-12")}>
            <span className="text-black">A</span>
            <Heart className="h-8 w-8 text-red-400" />
          </div>
          <div className={cn(baseIconClasses, "w-20 h-28 bg-white/15 rounded-lg border border-white/20 flex flex-col items-center justify-center text-5xl font-bold text-white bottom-8 right-8 rotate-12")}>
            <span className="text-black">K</span>
            <DiamondIcon className="h-8 w-8 text-red-400" />
          </div>
          {/* Subtle chip */}
          <div className={cn(baseIconClasses, "w-12 h-12 bg-gray-400/10 rounded-full border border-gray-300/20 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2")} />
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
          {/* More distinct playing cards */}
          <div className={cn(baseIconClasses, "w-20 h-28 bg-white/15 rounded-lg border border-white/20 flex flex-col items-center justify-center text-5xl font-bold text-white top-8 left-8 -rotate-12")}>
            <span className="text-red-400">9</span>
            <DiamondIcon className="h-8 w-8 text-red-400" />
          </div>
          <div className={cn(baseIconClasses, "w-20 h-28 bg-white/15 rounded-lg border border-white/20 flex flex-col items-center justify-center text-5xl font-bold text-white bottom-8 right-8 rotate-12")}>
            <span className="text-black">0</span>
            <Circle className="h-8 w-8 text-black" />
          </div>
          {/* Subtle chip */}
          <div className={cn(baseIconClasses, "w-12 h-12 bg-gray-400/10 rounded-full border border-gray-300/20 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2")} />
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
          {/* Dynamic line graph */}
          <svg className={cn(baseIconClasses, "w-full h-full top-0 left-0")} viewBox="0 0 100 100" preserveAspectRatio="none">
            <polyline points="0,100 20,70 40,80 60,50 80,60 100,20" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-400" />
          </svg>
          <Rocket className={cn(baseIconClasses, "h-24 w-24 bottom-4 right-4 -rotate-12 text-blue-400")} />
          <Sparkles className={cn(baseIconClasses, "h-16 w-16 top-1/4 left-1/4 rotate-45 text-yellow-300")} />
          <Sparkles className={cn(baseIconClasses, "h-12 w-12 bottom-1/4 left-1/2 -rotate-30 text-orange-300")} />
        </>
      );
    default:
      return null;
  }
};

export default GameVisuals;