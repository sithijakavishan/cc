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
    <div className="min-h-screen flex bg-background text-foreground">
      <MainSidebar /> {/* Left fixed sidebar */}

      <div className="flex flex-col flex-grow"> {/* Wrapper for header, main content, and footer */}
        <main className="flex-grow p-0 overflow-y-auto bg-background"> {/* Removed padding here, will add to children */}
          {/* Top bar for search, sign in/register - now full width */}
          <header className="flex items-center justify-end p-4 bg-card border-b border-border shadow-custom-light">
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

          <div className="p-6"> {/* Added padding back for the main content */}
            <Outlet /> {/* This will render Index.tsx or other main content */}
          </div>

          <footer className="bg-card text-muted-foreground p-4 text-center text-sm border-t border-border shadow-custom-light">
            <MadeWithDyad message="Play responsibly" />
          </footer>
        </main>
      </div>
      {/* BetSlip component removed */}
    </div>
  );
};

export default Layout;