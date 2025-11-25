"use client";

import React from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Home, Gamepad2, Gem, Wallet } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";


const MainSidebar = () => {
  const location = useLocation();
  const { user, logout } = useAuth();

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

  // This component is only rendered if not on an admin route, as handled by Layout.tsx
  return (
    <aside className="w-64 bg-sidebar text-sidebar-foreground p-4 border-r border-sidebar-border flex flex-col h-full animate-slide-in-left">
      {/* Logo/App Name */}
      <Link to="/" className="text-2xl font-bold flex items-center gap-2 mb-6 text-sidebar-primary-foreground">
        <Gem className="h-7 w-7 text-purple-400" />
        FUN Casino
      </Link>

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

      {/* User Info and Balance at the bottom */}
      {user ? (
        <div className="mt-auto pt-4 border-t border-sidebar-border space-y-3">
          {/* Balance Display */}
          <div className="flex items-center gap-2 bg-sidebar-accent text-sidebar-accent-foreground px-3 py-2 rounded-md text-lg font-semibold shadow-sm">
            <Wallet className="h-5 w-5 text-green-400" /> {/* Changed icon color to green */}
            <span className="text-green-400 font-bold">{user.balance.toLocaleString()} $FUN</span> {/* Green bold text */}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="w-full justify-start relative h-10 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
                <Avatar className="h-8 w-8 mr-2">
                  <AvatarFallback>{user.email.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className="flex-grow text-left">{user.email}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="start" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user.email}</p>
                  <p className="text-xs leading-none text-muted-foreground">
                    Role: {user.role}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {user.role === "admin" && (
                <DropdownMenuItem asChild>
                  <Link to="/admin">Admin Panel</Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={logout}>
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : (
        <div className="mt-auto pt-4 border-t border-sidebar-border">
          <Link to="/login">
            <Button className="w-full bg-sidebar-primary hover:bg-sidebar-primary/90 text-sidebar-primary-foreground">Login</Button>
          </Link>
        </div>
      )}
    </aside>
  );
};

export default MainSidebar;