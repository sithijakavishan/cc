import React from "react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const Index = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-[calc(100vh-72px-64px)] flex flex-col items-center justify-center text-center p-4">
      <h1 className="text-5xl font-extrabold mb-6 text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
        Welcome to FUN Casino!
      </h1>
      <p className="text-xl text-muted-foreground mb-8 max-w-2xl">
        Experience the thrill of a crypto casino simulation with Blackjack, Mines, Baccarat, Dice, and Plinko.
        All balances are in "$FUN" tokens – for entertainment and testing only!
      </p>
      {!user && (
        <div className="space-x-4">
          <Link to="/login">
            <Button size="lg" className="bg-purple-600 hover:bg-purple-700 text-white text-lg px-8 py-4 rounded-full shadow-lg transition-all duration-300 ease-in-out transform hover:scale-105">
              Login to Play
            </Button>
          </Link>
          {/* We can add a register link later */}
        </div>
      )}
      {user && (
        <div className="space-y-4">
          <p className="text-2xl font-semibold text-green-400">
            Hello, {user.email}! Your current balance is {user.balance.toLocaleString()} $FUN.
          </p>
          <p className="text-lg text-muted-foreground">
            Ready to try your luck? Choose a game from the navigation bar!
          </p>
          <Link to="/games">
            <Button size="lg" className="mt-4 bg-indigo-600 hover:bg-indigo-700 text-white text-lg px-8 py-4 rounded-full shadow-lg transition-all duration-300 ease-in-out transform hover:scale-105">
              Play Games
            </Button>
          </Link>
          {user.role === "admin" && (
            <Link to="/admin">
              <Button size="lg" variant="outline" className="mt-4 text-lg px-8 py-4 rounded-full shadow-lg transition-all duration-300 ease-in-out transform hover:scale-105 border-purple-500 text-purple-400 hover:bg-purple-900">
                Go to Admin Panel
              </Button>
            </Link>
          )}
        </div>
      )}
    </div>
  );
};

export default Index;