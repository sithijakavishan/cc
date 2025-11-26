"use client";

import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Gem, ChevronDown } from "lucide-react";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { sidebarNavItems } from "@/data/games"; // Import new nav items

const MainSidebar = () => {
  const location = useLocation();
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("casino"); // State for Casino/Sports toggle

  return (
    <aside className="w-64 bg-gray-900 text-gray-300 p-4 border-r border-gray-800 flex flex-col h-full animate-slide-in-left">
      {/* Logo */}
      <Link to="/" className="text-3xl font-bold flex items-center gap-2 mb-4 text-white">
        <Gem className="h-8 w-8 text-green-400" />
        Stake
      </Link>

      {/* Casino / Sports Toggle */}
      <div className="flex bg-gray-800 rounded-md p-1 mb-6">
        <Button
          variant="ghost"
          className={cn(
            "flex-1 h-8 text-sm font-medium",
            activeTab === "casino" ? "bg-green-600 text-white hover:bg-green-700" : "text-gray-400 hover:bg-gray-700"
          )}
          onClick={() => setActiveTab("casino")}
        >
          CASINO
        </Button>
        <Button
          variant="ghost"
          className={cn(
            "flex-1 h-8 text-sm font-medium",
            activeTab === "sports" ? "bg-green-600 text-white hover:bg-green-700" : "text-gray-400 hover:bg-gray-700"
          )}
          onClick={() => setActiveTab("sports")}
          disabled // Disable the Sports button as it's not implemented
        >
          SPORTS
        </Button>
      </div>

      <ScrollArea className="flex-grow pr-2 -mr-2"> {/* Added ScrollArea */}
        <nav className="space-y-1">
          {sidebarNavItems.map((section, sectionIndex) => (
            <div key={sectionIndex} className="mb-4">
              {section.section !== "General" && ( // Only show section title if not 'General'
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2 px-3">
                  {section.section}
                </h3>
              )}
              {section.items.map((item) => {
                const isActive = location.pathname === item.href;
                return item.disabled ? (
                  <span
                    key={item.name}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-gray-500 cursor-not-allowed opacity-70",
                    )}
                  >
                    <item.icon className="h-5 w-5" />
                    {item.name}
                  </span>
                ) : (
                  <Link
                    key={item.name}
                    to={item.href}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-gray-700 text-white"
                        : "text-gray-300 hover:bg-gray-800 hover:text-white"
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
        <div className="mt-auto pt-4 border-t border-gray-800 space-y-3">
          {/* Balance Display */}
          <div className="flex items-center justify-between gap-2 bg-gray-800 text-white px-3 py-2 rounded-md text-lg font-semibold shadow-sm">
            <span>Balance:</span>
            <span className="text-green-400 font-bold">{user.balance.toLocaleString()} $FUN</span>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="w-full justify-start relative h-10 rounded-md px-3 py-2 text-sm font-medium transition-colors hover:bg-gray-800 hover:text-white">
                <Avatar className="h-8 w-8 mr-2">
                  <AvatarFallback className="bg-green-600 text-white">{user.email.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className="flex-grow text-left">{user.email}</span>
                <ChevronDown className="ml-auto h-4 w-4 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 bg-gray-800 text-white border-gray-700" align="start" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user.email}</p>
                  <p className="text-xs leading-none text-gray-400">
                    Role: {user.role}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="bg-gray-700" />
              {user.role === "admin" && (
                <DropdownMenuItem asChild className="hover:bg-gray-700 cursor-pointer">
                  <Link to="/admin">Admin Panel</Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={logout} className="hover:bg-gray-700 cursor-pointer">
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : (
        <div className="mt-auto pt-4 border-t border-gray-800">
          <Link to="/login">
            <Button className="w-full bg-green-600 hover:bg-green-700 text-white">Login</Button>
          </Link>
        </div>
      )}
    </aside>
  );
};

export default MainSidebar;