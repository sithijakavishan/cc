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
import { useAuth } from "@/context/AuthContext";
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

  useEffect(() => {
    if (userToEdit) {
      setEmail(userToEdit.email);
      setRole(userToEdit.role);
      setBalance(userToEdit.balance);
    } else {
      // Reset form for new user
      setEmail("");
      setRole("player");
      setBalance(0);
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
      const success = updateUser(userToEdit.id, email, role, balance);
      if (success) {
        onFormClose();
      }
    } else {
      // Add new user
      const success = addUser(email, role, balance);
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