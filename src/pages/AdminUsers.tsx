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
      .select("id, first_name, last_name, avatar_url, balance, role, status, email:auth_users(email)");

    if (error) {
      console.error("Error fetching users:", error);
      toast.error("Failed to load users.");
      setUsers([]);
    } else if (data) {
      const usersWithEmail = data.map(profile => ({
        ...profile,
        email: (profile.email as { email: string } | null)?.email || "N/A" // Explicitly type profile.email
      }));
      setUsers(usersWithEmail as UserProfile[]);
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