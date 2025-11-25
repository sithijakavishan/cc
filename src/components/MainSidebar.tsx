"use client";

import React from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Home, Gamepad2, Gem } from "lucide-react";
import { useAuth } from "@/context/AuthContext"; // Import useAuth to check user role

const MainSidebar = () => {
  const location = useLocation();
  const { user } = useAuth(); // Get user from AuthContext

  const navItems = [
    {
      name: "Home",
      href: "/",
      icon: Home,
    },
    {
      name: "Games",
      href: "/games",
      icon: Gamepad2,
    },
    // Add more main navigation items here if needed
  ];

  // Do not render MainSidebar if on an admin route
  if (location.pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <aside className="w-64 bg-sidebar text-sidebar-foreground p-4 border-r border-sidebar-border flex flex-col h-full animate-slide-in-left">
      <div className="flex items-center gap-2 mb-6 text-2xl font-bold text-sidebar-primary-foreground">
        <Gem className="h-7 w-7 text-purple-400" />
        FUN Casino
      </div>
      <nav className="space-y-2 flex-grow">
        {navItems.map((item) => {
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-sidebar-foreground"
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>
      {user && (
        <div className="mt-auto pt-4 border-t border-sidebar-border">
          <p className="text-sm text-muted-foreground">Logged in as:</p>
          <p className="font-semibold text-sidebar-primary-foreground">{user.email}</p>
        </div>
      )}
    </aside>
  );
};

export default MainSidebar;