"use client";

import React from "react";
import { Outlet, useLocation, Link } from "react-router-dom";
import MainSidebar from "./MainSidebar";
import BetSlip from "./BetSlip"; // Import the new BetSlip component
import { MadeWithDyad } from "./made-with-dyad";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { Search } from "lucide-react";

const Layout = () => {
  const location = useLocation();
  const { user, logout } = useAuth();
  const isAdminRoute = location.pathname.startsWith("/admin");

  if (isAdminRoute) {
    return (
      <div className="flex min-h-screen bg-background text-foreground">
        <MainSidebar /> {/* AdminSidebar is rendered by AdminLayout */}
        <main className="flex-grow p-6">
          <Outlet />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-gray-900 text-white">
      <MainSidebar /> {/* Left fixed sidebar */}

      <div className="flex flex-col flex-grow"> {/* Main content area wrapper */}
        {/* Top bar for search, sign in/register */}
        <header className="flex items-center justify-between p-4 bg-gray-800 border-b border-gray-700">
          <div className="relative flex-grow max-w-md mr-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search your game"
              className="w-full pl-9 bg-gray-700 border-gray-600 text-white placeholder:text-gray-400 focus:border-green-500"
              disabled // Disable search input
            />
          </div>
          <div className="flex items-center space-x-2">
            {!user ? (
              <>
                <Link to="/login">
                  <Button variant="outline" className="bg-transparent border-gray-600 text-white hover:bg-gray-700">Sign In</Button>
                </Link>
                <Button className="bg-green-600 hover:bg-green-700 text-white" disabled>Register</Button> {/* Disable Register button */}
              </>
            ) : (
              // User is logged in, display user info or a simplified menu here if needed
              // For now, the user dropdown is in MainSidebar, so we'll keep this area minimal
              <span className="text-gray-300 text-sm">Welcome, {user.email.split('@')[0]}!</span>
            )}
          </div>
        </header>

        <main className="flex-grow p-6 overflow-y-auto bg-gray-900">
          <Outlet /> {/* This will render Index.tsx or other main content */}
        </main>

        <footer className="bg-gray-800 text-gray-400 p-4 text-center text-sm border-t border-gray-700">
          <p className="mb-2">
            This is a simulation for entertainment and testing. No real value. Not a gambling site.
          </p>
          <MadeWithDyad />
        </footer>
      </div>

      <BetSlip /> {/* Right fixed sidebar */}
    </div>
  );
};

export default Layout;