"use client";

import React from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Users, LayoutDashboard, Settings, Gem, ListChecks, DollarSign, Flag } from "lucide-react"; // Import new icons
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
import { sidebarNavItems } from "@/data/games"; // Import sidebarNavItems

const AdminSidebar = () => {
  const location = useLocation();
  const { user, logout } = useAuth();

  // Filter for admin-specific navigation items
  const adminNavItems = sidebarNavItems.flatMap(section => 
    section.section === "Admin" || section.section === "General" // Include General for admin dashboard
      ? section.items.map(item => ({ ...item, section: section.section }))
      : []
  );

  return (
    <aside className="w-64 bg-background text-foreground p-4 flex flex-col h-full">
      {/* Logo/App Name */}
      <Link to="/" className="text-2xl font-bold flex items-center gap-2 mb-6 text-foreground">
        <Gem className="h-7 w-7 text-primary" />
        Leo Bets
      </Link>

      <h2 className="text-xl font-bold mb-4 text-foreground">Admin Panel</h2>
      <nav className="space-y-2 flex-grow">
        {adminNavItems.map((item) => {
          const isActive = location.pathname === item.href;
          return (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-muted hover:text-foreground",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-foreground"
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* User Dropdown at the bottom for admin */}
      {user && (
        <div className="mt-auto pt-4 border-t border-border">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="w-full justify-start relative h-10 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-muted hover:text-foreground">
                <Avatar className="h-8 w-8 mr-2">
                  <AvatarFallback className="bg-primary text-primary-foreground">{user.email.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className="flex-grow text-left">{user.email}</span>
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
              <DropdownMenuItem asChild className="hover:bg-secondary cursor-pointer">
                <Link to="/">Back to Main Site</Link>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={logout} className="hover:bg-secondary cursor-pointer">
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
    </aside>
  );
};

export default AdminSidebar;