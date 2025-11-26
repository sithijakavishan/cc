"use client";

import React from "react";
import { Outlet, useLocation, Link } from "react-router-dom";
import MainSidebar from "./MainSidebar";
import { MadeWithDyad } from "./made-with-dyad";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";

const Layout = () => {
  const location = useLocation();
  const { user, loading } = useAuth();
  const isAdminRoute = location.pathname.startsWith("/admin");

  if (isAdminRoute) {
    return (
      <div className="flex min-h-screen bg-background text-foreground">
        <MainSidebar />
        <main className="flex-grow p-6">
          <Outlet />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      <MainSidebar />

      <div className="flex flex-col flex-grow">
        <header className="flex items-center justify-end p-4 bg-card border-b border-border shadow-custom-light">
          <div className="flex items-center space-x-2">
            {loading ? (
              <span className="text-muted-foreground text-sm">Loading...</span>
            ) : !user ? (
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
          <Outlet />
        </main>

        <footer className="bg-card text-muted-foreground p-4 text-center text-sm border-t border-border shadow-custom-light">
          <p className="mb-2">
            This is a simulation for entertainment and testing. No real value. Not a gambling site.
          </p>
          <MadeWithDyad />
        </footer>
      </div>
    </div>
  );
};

export default Layout;