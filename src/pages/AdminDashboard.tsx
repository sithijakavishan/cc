"use client";

import React, { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";
import { Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface UserProfile {
  id: string;
  email: string;
  role: "player" | "admin";
  balance: number;
  status: "active" | "banned";
}

// New interface for the raw data returned from Supabase with joined email
interface RawProfileData {
  id: string;
  role: "player" | "admin";
  balance: number;
  status: "active" | "banned";
  email: { email: string }[] | null; // Changed to array of objects
}

const AdminDashboard = () => {
  const { user: currentUser, loading } = useAuth();
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [fetchingUsers, setFetchingUsers] = useState(true);

  const fetchAllUsers = async () => {
    setFetchingUsers(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("id, email:auth_users(email), role, balance, status")
      .returns<RawProfileData[]>(); // Explicitly type the returned data

    if (error) {
      console.error("Error fetching all users:", error);
      toast.error("Failed to load all user data for dashboard.");
      setAllUsers([]);
    } else if (data) {
      const usersWithEmail: UserProfile[] = data.map(profile => ({
        id: profile.id,
        email: profile.email?.[0]?.email || "N/A", // Access .email property from array
        role: profile.role,
        balance: profile.balance,
        status: profile.status,
      }));
      setAllUsers(usersWithEmail);
    }
    setFetchingUsers(false);
  };

  useEffect(() => {
    if (!loading && currentUser && currentUser.role === "admin") {
      fetchAllUsers();
    }
  }, [loading, currentUser]);

  const totalUsers = allUsers.length;
  const totalBalance = allUsers.reduce((sum, user) => sum + user.balance, 0);
  const adminUsers = allUsers.filter(user => user.role === "admin").length;
  const playerUsers = allUsers.filter(user => user.role === "player").length;

  if (loading || fetchingUsers) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p>Loading dashboard data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Admin Dashboard</h1>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalUsers}</div>
            <p className="text-xs text-muted-foreground">
              {adminUsers} Admins, {playerUsers} Players
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total FUN Tokens</CardTitle>
            <span className="text-muted-foreground">$FUN</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalBalance.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Across all user accounts
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Sessions (Simulated)</CardTitle>
            <span className="text-muted-foreground">⚡</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">5</div>
            <p className="text-xs text-muted-foreground">
              Currently logged in
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Simulated Profit Margin</CardTitle>
            <span className="text-muted-foreground">📈</span>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">+1.5%</div>
            <p className="text-xs text-muted-foreground">
              Based on last 100 rounds
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;