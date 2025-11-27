"use client";

import React from "react";
import { Outlet, useLocation, Link } from "react-router-dom";
import MainSidebar from "./MainSidebar";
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
    <div className="min-h-screen flex flex-col bg-background text-foreground"> {/* Changed to flex-col */}
      <div className="flex flex-grow"> {/* New wrapper for sidebar and main content */}
        <MainSidebar /> {/* Left fixed sidebar */}

        <div className="flex flex-col flex-grow"> {/* Main content area wrapper */}
          {/* Top bar for search, sign in/register */}
          <header className="flex items-center justify-end p-4 bg-card border-b border-border shadow-custom-light">
            {/* Removed the search bar */}
            <div className="flex items-center space-x-2">
              {!user ? (
                <>
                  <Link to="/login">
                    <Button variant="outline" className="bg-transparent border-border text-foreground hover:bg-secondary">Sign In</Button>
                  </Link>
                </>
              ) : (
                <span className="text-muted-foreground text-sm">Welcome, {user.email.split('@')[0]}!</span>
              )}
            </div>
          </header>

          <main className="flex-grow p-6 overflow-y-auto bg-background">
            <Outlet /> {/* This will render Index.tsx or other main content */}
          </main>
        </div>
      </div>

      <footer className="bg-card text-muted-foreground p-4 text-center text-sm border-t border-border shadow-custom-light">
        <MadeWithDyad message="Play responsibly" />
      </footer>
      {/* BetSlip component removed */}
    </div>
  );
};

export default Layout;