"use client";

import React, { createContext, useContext, useState, ReactNode, useCallback } from "react";

interface GameContextType {
  activeBetGame: string | null;
  setActiveBetGame: (game: string | null) => void;
  isBetInProgress: boolean;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const GameProvider = ({ children }: { children: ReactNode }) => {
  const [activeBetGame, setActiveBetGameState] = useState<string | null>(null);

  const setActiveBetGame = useCallback((game: string | null) => {
    setActiveBetGameState(game);
  }, []);

  const isBetInProgress = activeBetGame !== null;

  return (
    <GameContext.Provider
      value={{
        activeBetGame,
        setActiveBetGame,
        isBetInProgress,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export const useGame = () => {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error("useGame must be used within a GameProvider");
  }
  return context;
};
