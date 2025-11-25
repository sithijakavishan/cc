"use client";

import React from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import MainSidebar from "./MainSidebar"; // Import the new MainSidebar
import { MadeWithDyad } from "./made-with-dyad";
import { cn } from "@/lib/utils"; // Import cn for conditional classNames

const Layout = () => {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <div className="flex flex-grow"> {/* Flex container for sidebar and main content */}
        {!isAdminRoute && <MainSidebar />} {/* Render MainSidebar only if not on an admin route */}
        <main className={cn(
          "flex-grow p-4",
          !isAdminRoute && "ml-0 lg:ml-0" // Adjust margin if MainSidebar is present
        )}>
          <Outlet />
        </main>
      </div>
      <footer className="bg-primary text-primary-foreground p-4 text-center text-sm">
        <p className="mb-2">
          This is a simulation for entertainment and testing. No real value. Not a gambling site.
        </p>
        <MadeWithDyad />
      </footer>
    </div>
  );
};

export default Layout;