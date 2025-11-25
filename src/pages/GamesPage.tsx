"use client";

import React from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dice5, WalletCards, Bomb, Gem, Play } from "lucide-react"; // Corrected import: Cards -> WalletCards

const games = [
  {
    name: "Dice Roll",
    description: "Bet on whether the dice roll will be over or under your target number.",
    path: "/dice",
    icon: Dice5,
    gradient: "from-blue-400 to-cyan-600",
  },
  {
    name: "Blackjack",
    description: "Try to get as close to 21 as possible without going over. Beat the dealer!",
    path: "/blackjack",
    icon: WalletCards, // Corrected icon usage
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
];

const GamesPage = () => {
  return (
    <div className="min-h-[calc(100vh-160px)] flex flex-col items-center p-4">
      <h1 className="text-5xl font-extrabold mb-8 text-center text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-fuchsia-600">
        Our Games
      </h1>
      <p className="text-xl text-muted-foreground mb-12 max-w-2xl text-center">
        Explore our exciting collection of casino games. Choose your favorite and try your luck!
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 w-full max-w-6xl">
        {games.map((game) => (
          <Card key={game.name} className="flex flex-col justify-between h-full transform transition-transform duration-300 hover:scale-105 hover:shadow-xl">
            <CardHeader>
              <div className="flex items-center justify-center mb-4">
                <game.icon className={`h-16 w-16 text-transparent bg-clip-text bg-gradient-to-r ${game.gradient}`} />
              </div>
              <CardTitle className="text-3xl font-bold text-center">{game.name}</CardTitle>
              <CardDescription className="text-center mt-2">{game.description}</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center pb-6">
              <Link to={game.path}>
                <Button size="lg" className={`text-lg px-8 py-4 rounded-full shadow-lg transition-all duration-300 ease-in-out bg-gradient-to-r ${game.gradient} text-white hover:opacity-90`}>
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