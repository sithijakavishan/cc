"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Gem, Crown, User as UserIcon, LogIn } from "lucide-react"; 
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface VipCardProps {
  userEmail?: string;
  userRole?: "player" | "admin";
}

const VipCard = ({ userEmail, userRole }: VipCardProps) => {
  const isLoggedIn = !!userEmail;
  const isVip = userRole === "admin";

  return (
    <Card className={cn(
      "relative w-full rounded-lg overflow-hidden mb-6 shadow-custom-medium flex flex-col", // Added flex-col for better layout control
      isLoggedIn 
        ? "bg-gradient-to-br from-purple-800 to-indigo-900 border-purple-700" 
        : "bg-gradient-to-br from-gray-700 to-gray-800 border-gray-600" // Different gradient for logged out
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
      <CardContent className="relative z-10 p-4 pt-0 flex-grow flex flex-col justify-between"> {/* flex-grow to push signature to bottom */}
        {isLoggedIn ? (
          <div className="space-y-2">
            <CardDescription className="text-sm text-gray-300">
              {userEmail}
            </CardDescription>
            <div className="flex items-center justify-between text-white text-base font-medium">
              <span>Role:</span>
              <span className={cn(isVip ? "text-yellow-300" : "text-blue-300")}>{userRole?.toUpperCase()}</span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center flex-grow space-y-4 py-4">
            <CardDescription className="text-base text-gray-300 text-center">
              Sign in to unlock VIP benefits!
            </CardDescription>
            <Link to="/login" className="w-full max-w-[180px]"> {/* Constrain button width */}
              <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground text-lg py-3">
                <LogIn className="mr-2 h-5 w-5" /> Sign In
              </Button>
            </Link>
          </div>
        )}
        <p className="text-center text-white text-4xl font-signature font-bold mt-4 opacity-80">
          Leo Bets
        </p>
      </CardContent>
    </Card>
  );
};

export default VipCard;