"use client";

import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Gem, ChevronDown } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useGame } from "@/context/GameContext";
import { toast } from "sonner";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { sidebarNavItems } from "@/data/games";
import VipCard from "./VipCard"; // Import the new VipCard component

const gameRoutes = ["/blackjack", "/mines", "/plinko", "/baccarat"];

const MainSidebar = () => {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { activeBetGame, isBetInProgress } = useGame();
  const [activeTab, setActiveTab] = useState("casino"); // State for Casino/Sports toggle

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (isBetInProgress && gameRoutes.includes(href) && href !== location.pathname) {
      e.preventDefault();
      toast.error(`Finish your current ${activeBetGame} game before switching!`);
      return false;
    }
    return true;
  };

  return (
    <aside className="w-64 bg-background text-foreground p-4 flex flex-col h-full animate-slide-in-left border-r border-border">
      {/* Logo */}
      <Link to="/" className="text-3xl font-bold flex items-center gap-2 mb-4 text-foreground">
        <Gem className="h-8 w-8 text-primary" />
        Leo Bets
      </Link>

      {/* Casino / Sports Toggle */}
      <div className="flex bg-secondary rounded-md p-1 mb-6">
        <Button
          variant="ghost"
          className={cn(
            "flex-1 h-8 text-sm font-medium",
            activeTab === "casino" ? "bg-primary text-primary-foreground hover:bg-primary/90" : "text-muted-foreground hover:bg-muted"
          )}
          onClick={() => setActiveTab("casino")}
        >
          CASINO
        </Button>
        {/* Removed Sports Button */}
      </div>

      {/* VIP Card - always rendered */}
      <VipCard
        userEmail={user?.email}
        userRole={user?.role}
        // Removed userId prop
      />

      <ScrollArea className="flex-grow pr-2 -mr-2">
        <nav className="space-y-2">
          {sidebarNavItems.map((section, sectionIndex) => (
            <div key={sectionIndex} className={cn("mb-6", sectionIndex > 0 && "pt-4")}>
              {section.section !== "General" && (
                <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-4 px-3">
                  {section.section}
                </h3>
              )}
              {section.items.map((item) => {
                const isActive = location.pathname === item.href;
                const isBlocked = isBetInProgress && gameRoutes.includes(item.href) && item.href !== location.pathname;
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    onClick={(e) => handleNavClick(e, item.href)}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-3 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground hover:bg-muted hover:text-foreground",
                      isBlocked && "opacity-50 cursor-not-allowed"
                    )}
                  >
                    <item.icon className="h-5 w-5" />
                    {item.name}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </ScrollArea>

      {/* User Info and Balance at the bottom */}
      {user ? (
        <div className="mt-auto pt-4 border-t border-border space-y-3">
          {/* Balance Display - now only here, not in VipCard */}
          <div className="flex items-center justify-between gap-2 bg-card text-foreground px-3 py-2 rounded-md text-lg font-semibold shadow-sm">
            <span>Balance:</span>
            <span className="text-primary font-bold">{user.balance.toLocaleString()} $USD</span>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="w-full justify-start relative h-1- rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-muted hover:text-foreground">
                <Avatar className="h-8 w-8 mr-2">
                  <AvatarFallback className="bg-primary text-primary-foreground">{user.email.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className="flex-grow text-left">{user.email}</span>
                <ChevronDown className="ml-auto h-4 w-4 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 bg-card text-foreground border-border" align="start" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user.email}</p>
                  <p className="text-xs leading-none text-muted-foreground">
                    Role: {user.role}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-border" />
              {user.role === "admin" && (
                <DropdownMenuItem asChild className="hover:bg-secondary cursor-pointer">
                  <Link to="/admin">Admin Panel</Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={logout} className="hover:bg-secondary cursor-pointer">
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : (
        <div className="mt-auto pt-4 border-t border-border">
          <Link to="/login">
            <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground">Login</Button>
          </Link>
        </div>
      )}
    </aside>
  );
};

export default MainSidebar;