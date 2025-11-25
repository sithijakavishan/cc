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
import { useAuth } from "@/context/Auth/AuthContext"; // Corrected import path
import { toast } from "sonner";

interface UserManagementFormProps {
  userToEdit?: any | null;
  onFormClose: () => void;
}

const UserManagementForm = ({ userToEdit, onFormClose }: UserManagementFormProps) => {
  const { addUser, updateUser } = useAuth();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"player" | "admin">("player");
  const [balance, setBalance] = useState(0);
  const [status, setStatus] = useState<"active" | "banned">("active"); // New state for status

  useEffect(() => {
    if (userToEdit) {
      setEmail(userToEdit.email);
      setRole(userToEdit.role);
      setBalance(userToEdit.balance);
      setStatus(userToEdit.status); // Set status for existing user
    } else {
      // Reset form for new user
      setEmail("");
      setRole("player");
      setBalance(0);
      setStatus("active"); // Default status for new user
    }
  }, [userToEdit]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !role) {
      toast.error("Email and Role are required.");
      return;
    }
    if (balance < 0) {
      toast.error("Balance cannot be negative.");
      return;
    }

    if (userToEdit) {
      // Update existing user
      const success = updateUser(userToEdit.id, email, role, balance, status); // Pass status
      if (success) {
        onFormClose();
      }
    } else {
      // Add new user
      const success = addUser(email, role, balance, status); // Pass status
      if (success) {
        onFormClose();
      }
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
          <div className="grid gap-2">
            <Label htmlFor="role">Role</Label>
            <Select value={role} onValueChange={(value: "player" | "admin") => setRole(value)}>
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
            <Label htmlFor="status">Status</Label> {/* New field for status */}
            <Select value={status} onValueChange={(value: "active" | "banned") => setStatus(value)}>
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
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onFormClose}>
              Cancel
            </Button>
            <Button type="submit">
              {userToEdit ? "Save Changes" : "Add User"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default UserManagementForm;