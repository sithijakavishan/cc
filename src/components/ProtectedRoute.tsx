"use client";

import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useSupabaseAuth } from "@/context/SupabaseAuthProvider"; // Use SupabaseAuth
import { toast } from "sonner";

interface ProtectedRouteProps {
  allowedRoles?: ("player" | "admin")[];
}

const ProtectedRoute = ({ allowedRoles }: ProtectedRouteProps) => {
  const { supabaseUser, profile, loading } = useSupabaseAuth();

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen text-xl">Loading user data...</div>;
  }

  if (!supabaseUser || !profile) {
    toast.error("You need to log in to access this page.");
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    toast.error("You do not have permission to access this page.");
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;