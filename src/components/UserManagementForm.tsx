"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

interface UserProfile {
  id: string;
  email: string;
  role: "player" | "admin";
  balance: number;
  status: "active" | "banned";
  first_name?: string;
  last_name?: string;
  avatar_url?: string;
}

interface UserManagementFormProps {
  userToEdit?: UserProfile | null;
  onFormClose: () => void;
}

const UserManagementForm = ({ userToEdit, onFormClose }: UserManagementFormProps) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState(""); // Only for new users
  const [role, setRole] = useState<"player" | "admin">("player");
  const [balance, setBalance] = useState(0);
  const [status, setStatus] = useState<"active" | "banned">("active");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (userToEdit) {
      setEmail(userToEdit.email);
      setRole(userToEdit.role);
      setBalance(userToEdit.balance);
      setStatus(userToEdit.status);
      setPassword(""); // Clear password for edit mode
    } else {
      // Reset form for new user
      setEmail("");
      setPassword("");
      setRole("player");
      setBalance(0);
      setStatus("active");
    }
  }, [userToEdit]);

  const handleAddUser = async () => {
    setLoading(true);
    // First, create the user in Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          first_name: "", // Can be extended to include first/last name in signup
          last_name: "",
        },
      },
    });

    if (authError) {
      toast.error(`Failed to create user account: ${authError.message}`);
      setLoading(false);
      return;
    }

    if (authData.user) {
      // The handle_new_user trigger should automatically create the profile.
      // We just need to update the balance, role, and status if they are different from defaults.
      const { error: profileUpdateError } = await supabase
        .from("profiles")
        .update({ balance, role, status })
        .eq("id", authData.user.id);

      if (profileUpdateError) {
        toast.error(`Failed to update user profile: ${profileUpdateError.message}`);
        // Consider deleting the auth user if profile update fails
        setLoading(false);
        return;
      }
      toast.success(`User ${email} created and profile updated successfully.`);
      onFormClose();
    }
    setLoading(false);
  };

  const handleUpdateUser = async (id: string) => {
    setLoading(true);
    // Update profile data
    const { error: profileError } = await supabase
      .from("profiles")
      .update({ role, balance, status })
      .eq("id", id);

    if (profileError) {
      toast.error(`Failed to update user profile: ${profileError.message}`);
      setLoading(false);
      return;
    }

    // If email needs to be updated, it's a separate auth operation
    // For simplicity, we're disabling email change for existing users in this form.
    toast.success(`User ${email} updated successfully.`);
    onFormClose();
    setLoading(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !role) {
      toast.error("Email and Role are required.");
      return;
    }
    if (balance < 0) {
      toast.error("Balance cannot be negative.");
      return;
    }
    if (!userToEdit && !password) {
      toast.error("Password is required for new users.");
      return;
    }

    if (userToEdit) {
      await handleUpdateUser(userToEdit.id);
    } else {
      await handleAddUser();
    }
  };

  return (
    <Card className="w-full max-w-lg">
      <CardHeader>
        <CardTitle>{userToEdit ? "Edit User" : "Add New User"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={!!userToEdit} // Prevent changing email for existing users for simplicity
            />
          </div>
          {!userToEdit && (
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required={!userToEdit}
              />
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="role">Role</Label>
            <Select value={role} onValueChange={(value: "player" | "admin") => setRole(value)} disabled={loading}>
              <SelectTrigger id="role">
                <SelectValue placeholder="Select a role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="player">Player</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="status">Status</Label>
            <Select value={status} onValueChange={(value: "active" | "banned") => setStatus(value)} disabled={loading}>
              <SelectTrigger id="status">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="banned">Banned</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="balance">Balance ($FUN)</Label>
            <Input
              id="balance"
              type="number"
              value={balance}
              onChange={(e) => setBalance(parseFloat(e.target.value))}
              required
              min="0"
              disabled={loading}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onFormClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : userToEdit ? "Save Changes" : "Add User"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default UserManagementForm;