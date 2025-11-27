"use client";

import React from 'react';
import { cn } from '@/lib/utils';
import { Gem } from 'lucide-react'; // Using Gem icon for theme

const SidebarGameArt = () => {
  return (
    <div className="relative w-full h-24 flex items-center justify-center mb-6">
      {/* Subtle glow effect */}
      <div className="absolute inset-0 rounded-lg blur-md opacity-10 bg-primary animate-pulse-medium"></div>
      
      {/* Card 1 (back) */}
      <div className={cn(
        "absolute w-28 h-20 rounded-lg shadow-lg card-back-pattern",
        "transform -rotate-6 translate-x-4 bg-opacity-80",
        "border-2 border-primary/50"
      )}></div>
      {/* Card 2 (front - simplified) */}
      <div className={cn(
        "absolute w-28 h-20 rounded-lg shadow-lg bg-card flex items-center justify-center",
        "transform rotate-6 -translate-x-4",
        "border-2 border-border"
      )}>
        <Gem className="h-10 w-10 text-primary opacity-70 animate-pulse-slow" />
      </div>
    </div>
  );
};

export default SidebarGameArt;