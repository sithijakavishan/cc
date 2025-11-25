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
import { useAuth } from "@/context/AuthContext";
import { Pencil, Trash2, PlusCircle, Ban, CheckCircle } from "lucide-react"; // Added Ban and CheckCircle icons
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
import { Badge } from "@/components/ui/badge"; // Import Badge component

interface UserManagementTableProps {
  onEditUser: (user: any) => void;
  onOpenNewUserForm: () => void;
}

const UserManagementTable = ({ onEditUser, onOpenNewUserForm }: UserManagementTableProps) => {
  const { users, deleteUser, adjustUserBalance, updateUserStatus } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [balanceAdjustment, setBalanceAdjustment] = useState<{ [key: string]: number }>({});
  const [adjustmentReason, setAdjustmentReason] = useState<{ [key: string]: string }>({});

  const filteredUsers = users.filter(user =>
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.status.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAdjustBalance = (userId: string) => {
    const amount = balanceAdjustment[userId] || 0;
    const reason = adjustmentReason[userId] || "Admin adjustment";
    if (amount !== 0) {
      adjustUserBalance(userId, amount, reason);
      setBalanceAdjustment(prev => ({ ...prev, [userId]: 0 })); // Reset input
      setAdjustmentReason(prev => ({ ...prev, [userId]: "" })); // Reset reason
    }
  };

  const handleToggleBan = (userId: string, currentStatus: "active" | "banned") => {
    const newStatus = currentStatus === "active" ? "banned" : "active";
    updateUserStatus(userId, newStatus);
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
              <TableHead>Status</TableHead> {/* New column for status */}
              <TableHead>Balance ($FUN)</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center"> {/* Adjusted colspan */}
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
                  </TableCell> {/* Display status */}
                  <TableCell>{user.balance.toLocaleString()}</TableCell>
                  <TableCell className="text-right flex items-center justify-end space-x-2">
                    <div className="flex items-center space-x-2">
                      <Input
                        type="number"
                        placeholder="Amount"
                        value={balanceAdjustment[user.id] || ""}
                        onChange={(e) => setBalanceAdjustment(prev => ({ ...prev, [user.id]: parseFloat(e.target.value) || 0 }))}
                        className="w-24"
                      />
                      <Input
                        type="text"
                        placeholder="Reason"
                        value={adjustmentReason[user.id] || ""}
                        onChange={(e) => setAdjustmentReason(prev => ({ ...prev, [user.id]: e.target.value }))}
                        className="w-32"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleAdjustBalance(user.id)}
                        disabled={!balanceAdjustment[user.id] || balanceAdjustment[user.id] === 0}
                      >
                        Adjust
                      </Button>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => onEditUser(user)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={user.status === "active" ? "outline" : "success"} // Assuming 'success' variant exists or use 'secondary'
                      size="sm"
                      onClick={() => handleToggleBan(user.id, user.status)}
                    >
                      {user.status === "active" ? <Ban className="h-4 w-4 text-red-500" /> : <CheckCircle className="h-4 w-4 text-green-500" />}
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm">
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
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteUser(user.id)}>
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