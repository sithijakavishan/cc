"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useBlocker, UNSAFE_NavigationContext } from "react-router-dom";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface BlockerProps {
  isBlocking: boolean;
  message?: string;
}

export const useGameBlocker = ({ isBlocking, message = "Are you sure you want to leave this game? Your current progress will be lost." }: BlockerProps) => {
  const navigator = React.useContext(UNSAFE_NavigationContext).navigator;
  const [showConfirm, setShowConfirm] = useState(false);
  const [lastLocation, setLastLocation] = useState<any>(null);
  const [confirmedNavigation, setConfirmedNavigation] = useState(false);

  const blocker = useCallback(
    ({ currentLocation, nextLocation }) => {
      if (!isBlocking || confirmedNavigation) {
        return false; // Don't block if not blocking or navigation is confirmed
      }

      // Block if trying to navigate away from the current game page
      if (currentLocation.pathname !== nextLocation.pathname) {
        setShowConfirm(true);
        setLastLocation(nextLocation);
        return true; // Block navigation
      }
      return false; // Don't block if navigating within the same page (e.g., hash change)
    },
    [isBlocking, confirmedNavigation]
  );

  const unblock = useBlocker(blocker);

  const handleConfirmNavigation = useCallback(() => {
    setShowConfirm(false);
    setConfirmedNavigation(true);
  }, []);

  const handleCancelNavigation = useCallback(() => {
    setShowConfirm(false);
    setLastLocation(null);
    unblock.reset(); // Reset the blocker state
  }, [unblock]);

  useEffect(() => {
    if (confirmedNavigation && lastLocation) {
      setConfirmedNavigation(false); // Reset for next time
      navigator.go(lastLocation.idx - window.history.state.idx); // Navigate to the blocked location
      setLastLocation(null);
    }
  }, [confirmedNavigation, lastLocation, navigator]);

  const BlockerDialog = () => (
    <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirm Navigation</AlertDialogTitle>
          <AlertDialogDescription>
            {message}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={handleCancelNavigation}>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleConfirmNavigation}>Leave Game</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  return { BlockerDialog };
};