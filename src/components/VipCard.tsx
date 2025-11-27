"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Gem, Crown, User as UserIcon, LogIn, Hash } from "lucide-react"; // Changed DollarSign to Hash
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface VipCardProps {
  userEmail?: string;
  userRole?: "player" | "admin";
  userId?: string; // Changed from userBalance to userId
}

const VipCard = ({ userEmail, userRole, userId }: VipCardProps) => {
  const isLoggedIn = !!userEmail;
  const isVip = userRole === "admin"; // Simple logic for VIP status, can be expanded

  return (
    <Card className={cn(
      "relative w-full rounded-lg overflow-hidden mb-6 shadow-custom-medium",
      isLoggedIn ? "bg-gradient-to-br from-purple-800 to-indigo-900 border-purple-700" : "bg-gradient-to-br from-gray-800 to-gray-950 border-gray-700"
    )}>
      {/* Background overlay for visual flair */}
      <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'url(/placeholder.svg)', backgroundSize: 'cover', backgroundPosition: 'center' }}></div>
      <div className="absolute inset-0 bg-black/40"></div>

      <CardHeader className="relative z-10 p-4 pb-2 flex flex-row items-center justify-between">
        <div className="flex items-center space-x-2">
          {isLoggedIn ? (
            isVip ? (
              <Crown className="h-6 w-6 text-yellow-400" />
            ) : (
              <UserIcon className="h-6 w-6 text-blue-300" />
            )
          ) : (
            <UserIcon className="h-6 w-6 text-gray-400" />
          )}
          <CardTitle className="text-xl font-bold text-white">
            {isLoggedIn ? (isVip ? "VIP Member" : "Player Card") : "Guest Access"}
          </CardTitle>
        </div>
        <Gem className="h-6 w-6 text-primary" />
      </CardHeader>
      <CardContent className="relative z-10 p-4 pt-0 space-y-2">
        <CardDescription className="text-sm text-gray-300">
          {isLoggedIn ? userEmail : "Sign in to unlock VIP benefits!"}
        </CardDescription>
        {isLoggedIn ? (
          <>
            <div className="flex items-center justify-between text-white text-base font-medium">
              <span>Role:</span>
              <span className={cn(isVip ? "text-yellow-300" : "text-blue-300")}>{userRole?.toUpperCase()}</span>
            </div>
            <div className="flex items-center justify-between text-white text-base font-medium">
              <span>User ID:</span> {/* Changed label to User ID */}
              <span className="flex items-center text-primary">
                <Hash className="h-4 w-4 mr-1" /> {userId?.substring(0, 8)}... {/* Display truncated ID */}
              </span>
            </div>
          </>
        ) : (
          <Link to="/login" className="w-full">
            <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground mt-2">
              <LogIn className="mr-2 h-4 w-4" /> Sign In
            </Button>
          </Link>
        )}
      </CardContent>
    </Card>
  );
};

export default VipCard;