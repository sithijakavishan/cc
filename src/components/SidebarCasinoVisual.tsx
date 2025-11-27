"use client";

import React from 'react';
import { cn } from '@/lib/utils';
import { Gem, WalletCards, Bomb, Play } from 'lucide-react';

const SidebarCasinoVisual = () => {
  const baseIconClasses = "absolute opacity-20 z-10 text-white"; 

  return (
    <div className="relative w-full h-24 rounded-lg overflow-hidden mb-6 bg-gradient-to-br from-gray-800 to-gray-950 border border-gray-700 shadow-custom-medium">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 to-purple-900 opacity-70"></div>

      {/* Dynamic Icons */}
      <Gem className={cn(baseIconClasses, "h-12 w-12 top-2 left-2 rotate-12 animate-pulse-slow")} />
      <WalletCards className={cn(baseIconClasses, "h-16 w-16 bottom-2 right-2 -rotate-12 animate-pulse-medium")} />
      <Bomb className={cn(baseIconClasses, "h-10 w-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-6 animate-pulse-fast")} />
      <Play className={cn(baseIconClasses, "h-8 w-8 top-4 right-4 -rotate-6 animate-pulse-slow")} />
    </div>
  );
};

export default SidebarCasinoVisual;