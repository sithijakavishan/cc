"use client";

import React, { createContext, useContext, useState, ReactNode, useEffect } from "react";

interface GameStatusContextType {
  isGameInPlay: boolean;
  setIsGameInPlay: (inPlay: boolean) => void;
}

const GameStatusContext = createContext<GameStatusContextType | undefined>(undefined);

export const GameStatusProvider = ({ children }: { children: ReactNode }) => {
  const [isGameInPlay, setIsGameInPlay] = useState(false);

  // Optional: Log changes for debugging
  useEffect(() => {
    console.log("Game in play status:", isGameInPlay);
  }, [isGameInPlay]);

  return (
    <GameStatusContext.Provider value={{ isGameInPlay, setIsGameInPlay }}>
      {children}
    </GameStatusContext.Provider>
  );
};

export const useGameStatus = () => {
  const context = useContext(GameStatusContext);
  if (context === undefined) {
    throw new Error("useGameStatus must be used within a GameStatusProvider");
  }
  return context;
};