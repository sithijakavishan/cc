"use client";

import React, { useState, useEffect, useCallback } from "react";
import UserManagementTable from "@/components/UserManagementTable";
import UserManagementForm from "@/components/UserManagementForm";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext"; // Import useAuth to get current user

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
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  balance: number;
  role: "player" | "admin";
  status: "active" | "banned";
  email: { email: string }[] | null; // Changed to array of objects
}

const AdminUsers = () => {
  const { user: currentUser, loading } = useAuth(); // Get current user from AuthContext
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [fetchingUsers, setFetchingUsers] = useState(true);

  const fetchUsers = useCallback(async () => {
    setFetchingUsers(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("id, first_name, last_name, avatar_url, balance, role, status, email:auth_users(email)")
      .returns<RawProfileData[]>(); // Explicitly type the returned data

    if (error) {
      console.error("Error fetching users:", error);
      toast.error("Failed to load users.");
      setUsers([]);
    } else if (data) {
      const usersWithEmail: UserProfile[] = data.map(profile => ({
        id: profile.id,
        email: profile.email?.[0]?.email || "N/A", // Access .email property from array
        role: profile.role,
        balance: profile.balance,
        status: profile.status,
        // first_name, last_name, avatar_url are not part of UserProfile in this file,
        // but are fetched. If needed, UserProfile should be updated.
      }));
      setUsers(usersWithEmail);
    }
    setFetchingUsers(false);
  }, []);

  useEffect(() => {
    if (!loading && currentUser && currentUser.role === "admin") {
      fetchUsers();
    }
  }, [loading, currentUser, fetchUsers]);

  const handleEditUser = (user: UserProfile) => {
    setEditingUser(user);
    setShowForm(true);
  };

  const handleOpenNewUserForm = () => {
    setEditingUser(null);
    setShowForm(true);
  };

  const handleFormClose = () => {
    setShowForm(false);
    setEditingUser(null);
    fetchUsers(); // Refresh user list after form close
  };

  if (loading || fetchingUsers) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">User Management</h1>
        <p>Loading user data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">User Management</h1>
      {showForm ? (
        <UserManagementForm userToEdit={editingUser} onFormClose={handleFormClose} />
      ) : (
        <UserManagementTable users={users} onEditUser={handleEditUser} onOpenNewUserForm={handleOpenNewUserForm} onUserAction={fetchUsers} />
      )}
    </div>
  );
};

export default AdminUsers;