"use client";

import React, { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, PlusCircle, Ban, CheckCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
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
import { Badge } from "@/components/ui/badge";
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

interface UserManagementTableProps {
  users: UserProfile[];
  onEditUser: (user: UserProfile) => void;
  onOpenNewUserForm: () => void;
  onUserAction: () => void; // Callback to refresh user list after an action
}

const UserManagementTable = ({ users, onEditUser, onOpenNewUserForm, onUserAction }: UserManagementTableProps) => {
  const { user: currentUser } = useAuth(); // Get current user from AuthContext
  const [searchTerm, setSearchTerm] = useState("");
  const [balanceAdjustment, setBalanceAdjustment] = useState<{ [key: string]: number }>({});
  const [adjustmentReason, setAdjustmentReason] = useState<{ [key: string]: string }>({});
  const [loadingUserId, setLoadingUserId] = useState<string | null>(null); // To disable buttons during action

  const filteredUsers = users.filter(user =>
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.status.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAdjustBalance = async (userId: string, currentBalance: number) => {
    setLoadingUserId(userId);
    const amount = balanceAdjustment[userId] || 0;
    const reason = adjustmentReason[userId] || "Admin adjustment";

    if (amount === 0) {
      toast.info("Enter a non-zero amount to adjust balance.");
      setLoadingUserId(null);
      return;
    }

    const newBalance = currentBalance + amount;
    if (newBalance < 0) {
      toast.error(`Cannot set negative balance for user. Current: ${currentBalance}, Adjustment: ${amount}`);
      setLoadingUserId(null);
      return;
    }

    const { error } = await supabase
      .from("profiles")
      .update({ balance: newBalance })
      .eq("id", userId);

    if (error) {
      toast.error(`Failed to adjust balance: ${error.message}`);
    } else {
      toast.success(`Balance for user ${users.find(u => u.id === userId)?.email} adjusted by ${amount}.`);
      setBalanceAdjustment(prev => ({ ...prev, [userId]: 0 }));
      setAdjustmentReason(prev => ({ ...prev, [userId]: "" }));
      onUserAction(); // Refresh the user list
    }
    setLoadingUserId(null);
  };

  const handleDeleteUser = async (userId: string) => {
    setLoadingUserId(userId);
    if (currentUser && currentUser.id === userId) {
      toast.error("Cannot delete the currently logged-in user.");
      setLoadingUserId(null);
      return;
    }

    // Deleting the user from auth.users will cascade delete their profile
    const { error } = await supabase.auth.admin.deleteUser(userId);

    if (error) {
      toast.error(`Failed to delete user: ${error.message}`);
    } else {
      toast.success("User deleted successfully.");
      onUserAction(); // Refresh the user list
    }
    setLoadingUserId(null);
  };

  const handleToggleBan = async (userId: string, currentStatus: "active" | "banned") => {
    setLoadingUserId(userId);
    if (currentUser && currentUser.id === userId) {
      toast.error("Cannot change status of the currently logged-in user.");
      setLoadingUserId(null);
      return;
    }

    const newStatus = currentStatus === "active" ? "banned" : "active";
    const { error } = await supabase
      .from("profiles")
      .update({ status: newStatus })
      .eq("id", userId);

    if (error) {
      toast.error(`Failed to update user status: ${error.message}`);
    } else {
      toast.success(`User status for ${users.find(u => u.id === userId)?.email} updated to ${newStatus}.`);
      onUserAction(); // Refresh the user list
    }
    setLoadingUserId(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <Input
          placeholder="Search users by email, role, ID, or status..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="max-w-sm"
        />
        <Button onClick={onOpenNewUserForm}>
          <PlusCircle className="mr-2 h-4 w-4" /> Add New User
        </Button>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Balance ($FUN)</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  No users found.
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.id.substring(0, 6)}...</TableCell>
                  <TableCell>{user.email}</TableCell>
                  <TableCell>{user.role}</TableCell>
                  <TableCell>
                    <Badge variant={user.status === "active" ? "secondary" : "destructive"}>
                      {user.status.charAt(0).toUpperCase() + user.status.slice(1)}
                    </Badge>
                  </TableCell>
                  <TableCell>{user.balance.toLocaleString()}</TableCell>
                  <TableCell className="text-right flex items-center justify-end space-x-2">
                    <div className="flex items-center space-x-2">
                      <Input
                        type="number"
                        placeholder="Amount"
                        value={balanceAdjustment[user.id] || ""}
                        onChange={(e) => setBalanceAdjustment(prev => ({ ...prev, [user.id]: parseFloat(e.target.value) || 0 }))}
                        className="w-24"
                        disabled={loadingUserId === user.id}
                      />
                      <Input
                        type="text"
                        placeholder="Reason"
                        value={adjustmentReason[user.id] || ""}
                        onChange={(e) => setAdjustmentReason(prev => ({ ...prev, [user.id]: e.target.value }))}
                        className="w-32"
                        disabled={loadingUserId === user.id}
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAdjustBalance(user.id, user.balance)}
                        disabled={loadingUserId === user.id || !balanceAdjustment[user.id] || balanceAdjustment[user.id] === 0}
                      >
                        Adjust
                      </Button>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => onEditUser(user)} disabled={loadingUserId === user.id}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={user.status === "active" ? "outline" : "default"}
                      size="sm"
                      onClick={() => handleToggleBan(user.id, user.status)}
                      disabled={loadingUserId === user.id || (currentUser && currentUser.id === user.id)}
                    >
                      {user.status === "active" ? <Ban className="h-4 w-4 text-red-500" /> : <CheckCircle className="h-4 w-4 text-green-500" />}
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" disabled={loadingUserId === user.id || (currentUser && currentUser.id === user.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the user
                            <span className="font-bold"> {user.email}</span> and remove their data from our servers.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel disabled={loadingUserId === user.id}>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteUser(user.id)} disabled={loadingUserId === user.id}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default UserManagementTable;