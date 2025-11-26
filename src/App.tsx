import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Layout from "./components/Layout";
import AdminLayout from "./components/AdminLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import Index from "./pages/Index";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import AdminDashboard from "./pages/AdminDashboard";
import AdminUsers from "./pages/AdminUsers";
import AdminSettings from "./pages/AdminSettings";
import BlackjackGame from "./pages/BlackjackGame";
import MinesGame from "./pages/MinesGame";
import BaccaratGame from "./pages/BaccaratGame";
import PlinkoGame from "./pages/PlinkoGame";
import GamesPage from "./pages/GamesPage"; 
import React, { useState, useCallback } from "react"; // Keep React import and add useState for game state

import GameLayout from "./components/GameLayout"; // Import the new GameLayout

const queryClient = new QueryClient();

const App = () => {
  // State for Baccarat game controls, lifted to App.tsx to pass to GameLayout
  const [baccaratBetAmount, setBaccaratBetAmount] = useState<number>(10);
  const [baccaratGameState, setBaccaratGameState] = useState<"betting" | "dealing" | "gameOver">("betting");
  const [baccaratCurrentBetOn, setBaccaratCurrentBetOn] = useState<"player" | "banker" | "tie" | null>(null);
  const [baccaratTotalBet, setBaccaratTotalBet] = useState<number>(0);

  // Functions to be passed down to BaccaratGame and then exposed back up to App.tsx
  // These will then be passed to GameLayout and GameControlsSidebar
  const [baccaratOnPlaceBet, setBaccaratOnPlaceBet] = useState<(() => void) | null>(null);
  const [baccaratOnUndoBet, setBaccaratOnUndoBet] = useState<(() => void) | null>(null);
  const [baccaratOnClearBets, setBaccaratOnClearBets] = useState<(() => void) | null>(null);

  const handleSetBaccaratOnPlaceBet = useCallback((func: () => void) => {
    setBaccaratOnPlaceBet(() => func);
  }, []);

  const handleSetBaccaratOnUndoBet = useCallback((func: () => void) => {
    setBaccaratOnUndoBet(() => func);
  }, []);

  const handleSetBaccaratOnClearBets = useCallback((func: () => void) => {
    setBaccaratOnClearBets(() => func);
  }, []);


  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<Index />} />
                <Route path="login" element={<Login />} />
                {/* Protected Routes for authenticated users */}
                <Route element={<ProtectedRoute />}>
                  <Route path="games" element={<GamesPage />} />
                  <Route path="blackjack" element={<BlackjackGame />} />
                  <Route path="mines" element={<MinesGame />} />
                  <Route path="plinko" element={<PlinkoGame />} />
                  {/* Baccarat uses the new GameLayout */}
                  <Route 
                    path="baccarat" 
                    element={
                      <GameLayout 
                        betAmount={baccaratBetAmount} 
                        setBetAmount={setBaccaratBetAmount} 
                        onPlaceBet={baccaratOnPlaceBet || (() => {})} // Pass the function from BaccaratGame
                        gameState={baccaratGameState}
                        currentBetOn={baccaratCurrentBetOn}
                        totalBet={baccaratTotalBet}
                        onUndoBet={baccaratOnUndoBet || (() => {})} // Pass undo function
                        onClearBets={baccaratOnClearBets || (() => {})} // Pass clear function
                      />
                    }
                  >
                    <Route 
                      index 
                      element={
                        <BaccaratGame 
                          betAmount={baccaratBetAmount} 
                          setBetAmount={setBaccaratBetAmount} 
                          gameState={baccaratGameState} 
                          setGameState={setBaccaratGameState}
                          currentBetOn={baccaratCurrentBetOn}
                          setBaccaratCurrentBetOn={setBaccaratCurrentBetOn}
                          setBaccaratTotalBet={setBaccaratTotalBet}
                          onPlaceBetFromSidebar={handleSetBaccaratOnPlaceBet} // Pass setter for onPlaceBet
                          onUndoBetFromSidebar={handleSetBaccaratOnUndoBet} // Pass setter for onUndoBet
                          onClearBetsFromSidebar={handleSetBaccaratOnClearBets} // Pass setter for onClearBets
                        />
                      } 
                    />
                  </Route>
                  {/* Add other player games here */}
                </Route>
                {/* Admin Protected Routes */}
                <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
                  <Route path="admin" element={<AdminLayout />}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="users" element={<AdminUsers />} />
                    <Route path="settings" element={<AdminSettings />} />
                    {/* Add other admin routes here */}
                  </Route>
                </Route>
                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;