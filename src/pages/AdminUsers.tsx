"use client";

import React, { useState } from "react";
import UserManagementTable from "@/components/UserManagementTable";
import UserManagementForm from "@/components/UserManagementForm";

const AdminUsers = () => {
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [showForm, setShowForm] = useState(false);

  const handleEditUser = (user: any) => {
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
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">User Management</h1>
      {showForm ? (
        <UserManagementForm userToEdit={editingUser} onFormClose={handleFormClose} />
      ) : (
        <UserManagementTable onEditUser={handleEditUser} onOpenNewUserForm={handleOpenNewUserForm} />
      )}
    </div>
  );
};

export default AdminUsers;