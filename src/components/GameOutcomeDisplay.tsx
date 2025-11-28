"use client";

import React, { useEffect, useState } from "react"; // Import useState
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, XCircle, RefreshCw, Flag } from "lucide-react"; // Added Flag icon
import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/context/AuthContext"; // Import useAuth
import { toast } from "sonner"; // Import toast from sonner

interface GameOutcomeDisplayProps {
  outcome: "win" | "lose" | "push" | "cashed_out";
  betAmount: number;
  payout: number; // Net change in balance (winnings - bet or -bet)
  message?: string;
  onPlayAgain: () => void;
  betId: string | null; // New: Pass the betId for reporting
}

const GameOutcomeDisplay = ({
  outcome,
  betAmount,
  payout,
  message,
  onPlayAgain,
  betId, // Destructure betId
}: GameOutcomeDisplayProps) => {
  const { user, reportBet } = useAuth(); // Use reportBet from AuthContext
  const [reportReason, setReportReason] = useState("");

  const isWin = outcome === "win" || outcome === "cashed_out";
  const isPush = outcome === "push";
  const isLose = outcome === "lose";

  const title = isWin ? "You Won!" : isLose ? "You Lost!" : "Push!";
  const icon = isWin ? <CheckCircle className="h-8 w-8 text-green-500" /> : isLose ? <XCircle className="h-8 w-8 text-red-500" /> : <RefreshCw className="h-8 w-8 text-blue-500" />;
  const textColor = isWin ? "text-green-500" : isLose ? "text-red-500" : "text-blue-500";
  const cardBorderColor = isWin ? "border-green-600" : isLose ? "border-red-600" : "border-blue-600";

  useEffect(() => {
    console.log("GameOutcomeDisplay rendered with props:", { outcome, betAmount, payout, message, betId });
  }, [outcome, betAmount, payout, message, betId]);

  const handleReportSubmit = () => {
    if (user && betId && reportReason.trim()) {
      reportBet(user.id, betId, reportReason.trim());
      setReportReason(""); // Clear reason after submission
    } else {
      // Handle cases where user is not logged in, betId is missing, or reason is empty
      if (!user) toast.error("You must be logged in to report an issue.");
      else if (!betId) toast.error("Cannot report this bet. Bet ID is missing.");
      else toast.error("Please provide a reason for your report.");
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4 animate-fade-in">
      <Card className={cn("w-full max-w-sm text-center shadow-2xl", cardBorderColor, "border-4")}>
        <CardHeader className="flex flex-col items-center justify-center space-y-2 p-4">
          {icon}
          <CardTitle className={cn("text-3xl font-bold", textColor)}>
            {title}
          </CardTitle>
          {message && <CardDescription className="text-base text-muted-foreground">{message}</CardDescription>}
        </CardHeader>
        <CardContent className="space-y-3 p-4 pt-0">
          <div className="flex justify-between text-base font-medium">
            <span>Bet Amount:</span>
            <span>{betAmount.toLocaleString()} $USD</span>
          </div>
          <div className="flex justify-between text-base font-bold">
            <span>Net Change:</span>
            <span className={textColor}>
              {payout >= 0 ? `+${payout.toLocaleString()}` : payout.toLocaleString()} $USD
            </span>
          </div>
          <Button onClick={onPlayAgain} className="w-full text-base py-4 mt-4 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white">
            <RefreshCw className="mr-2 h-4 w-4" /> Play Again
          </Button>

          {/* Report Issue Button and Dialog */}
          {user && betId && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="w-full mt-2 text-sm py-3 bg-secondary hover:bg-secondary/80 text-secondary-foreground">
                  <Flag className="mr-2 h-4 w-4" /> Report Issue
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Report an Issue with this Bet</AlertDialogTitle>
                  <AlertDialogDescription>
                    Please describe what went wrong with Bet ID: <span className="font-bold">{betId}</span>.
                    Your report will be reviewed by an administrator.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <Textarea
                  placeholder="e.g., 'The cards dealt were incorrect', 'My balance wasn't updated correctly'"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="min-h-[100px]"
                />
                <AlertDialogFooter>
                  <AlertDialogCancel onClick={() => setReportReason("")}>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleReportSubmit} disabled={!reportReason.trim()}>
                    Submit Report
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default GameOutcomeDisplay;