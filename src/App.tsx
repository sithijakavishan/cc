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
import CrashGame from "./pages/CrashGame"; // Import CrashGame
import React from "react";

// Removed: import GameLayout from "./components/GameLayout"; // No longer needed

const queryClient = new QueryClient();

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              {/* Main site layout for general pages */}
              <Route path="/" element={<Layout />}>
                <Route index element={<Index />} />
                <Route path="login" element={<Login />} />
                {/* Protected Routes for authenticated users */}
                <Route element={<ProtectedRoute />}>
                  <Route path="games" element={<GamesPage />} />
                  <Route path="blackjack" element={<BlackjackGame />} />
                  <Route path="mines" element={<MinesGame />} />
                  <Route path="plinko" element={<PlinkoGame />} />
                  <Route path="baccarat" element={<BaccaratGame />} />
                  <Route path="crash" element={<CrashGame />} /> {/* Add CrashGame route */}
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
              {/* Removed the separate Baccarat route with GameLayout */}
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;