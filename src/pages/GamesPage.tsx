"use client";

import React from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { WalletCards, Bomb, Gem, Play, Diamond } from "lucide-react"; // Added Diamond for a generic game icon if needed

const games = [
  {
    name: "Blackjack",
    description: "Try to get as close to 21 as possible without going over. Beat the dealer!",
    path: "/blackjack",
    icon: WalletCards,
    gradient: "from-green-400 to-emerald-600",
  },
  {
    name: "Mines",
    description: "Click cells to reveal multipliers and cash out before hitting a mine!",
    path: "/mines",
    icon: Bomb,
    gradient: "from-yellow-400 to-orange-600",
  },
  {
    name: "Baccarat",
    description: "Bet on Player, Banker, or Tie. Closest to 9 wins!",
    path: "/baccarat",
    icon: Gem,
    gradient: "from-red-400 to-purple-600",
  },
  {
    name: "Plinko",
    description: "Drop the chip and watch it bounce to a multiplier!",
    path: "/plinko",
    icon: Play,
    gradient: "from-purple-400 to-pink-600",
  },
  {
    name: "Crash",
    description: "Watch the multiplier grow and cash out before it crashes!",
    path: "/crash",
    icon: Diamond, // Using Diamond as a generic icon for Crash
    gradient: "from-pink-400 to-red-600",
  },
];

const GamesPage = () => {
  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col items-center p-4 bg-gradient-to-b from-background to-gray-950"> {/* Added subtle background gradient */}
      <h1 className="text-5xl md:text-6xl font-extrabold mb-6 text-center text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-500 to-fuchsia-600 drop-shadow-lg">
        Our Games
      </h1>
      <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-3xl text-center leading-relaxed">
        Explore our exciting collection of casino games. Choose your favorite and try your luck!
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 w-full max-w-7xl"> {/* Adjusted grid columns and max-width */}
        {games.map((game) => (
          <Card 
            key={game.name} 
            className="flex flex-col justify-between h-full 
                       bg-card border border-border shadow-xl rounded-lg 
                       transform transition-all duration-300 ease-in-out 
                       hover:scale-[1.02] hover:shadow-2xl hover:border-primary group" // Enhanced hover effects and group class
          >
            <CardHeader className="p-4 pb-0">
              <div className="flex items-center justify-center mb-4">
                <game.icon className={`h-16 w-16 text-transparent bg-clip-text bg-gradient-to-r ${game.gradient} 
                                      transition-transform duration-300 group-hover:scale-110`} /> {/* Icon hover effect */}
              </div>
              <CardTitle className="text-2xl font-bold text-center text-foreground group-hover:text-primary transition-colors duration-300">
                {game.name}
              </CardTitle>
              <CardDescription className="text-center mt-2 text-muted-foreground text-sm">
                {game.description}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center p-4 pt-2">
              <Link to={game.path} className="w-full">
                <Button 
                  size="lg" 
                  className={`w-full text-lg px-8 py-4 rounded-full shadow-lg 
                              transition-all duration-300 ease-in-out 
                              bg-gradient-to-r ${game.gradient} text-white 
                              hover:opacity-90 hover:shadow-xl`} // Button hover effect
                >
                  Play Now
                </Button>
              </Link>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default GamesPage;