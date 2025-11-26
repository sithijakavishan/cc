"use client";

import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useCallback,
  useEffect,
} from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSupabaseAuth } from "./SupabaseAuthProvider"; // Import the new SupabaseAuth hook

interface User {
  id: string;
  email: string;
  role: "player" | "admin";
  balance: number;
  status: "active" | "banned";
}

interface GlobalGameSettings {
  globalHouseEdge: number; // Percentage, e.g., 2 for 2%
}

interface AuthContextType {
  user: User | null;
  users: User[]; // Added to manage all users
  globalSettings: GlobalGameSettings; // New: Global game settings
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateBalance: (amount: number) => Promise<boolean>; // For the currently logged-in user
  getUsers: () => Promise<User[]>;
  addUser: (email: string, role: "player" | "admin", initialBalance: number, status: "active" | "banned") => Promise<boolean>;
  updateUser: (id: string, email: string, role: "player" | "admin", balance: number, status: "active" | "banned") => Promise<boolean>;
  deleteUser: (id: string) => Promise<boolean>;
  adjustUserBalance: (id: string, amount: number, reason: string) => Promise<boolean>;
  updateUserStatus: (id: string, status: "active" | "banned") => Promise<boolean>;
  updateGlobalHouseEdge: (edge: number) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_GLOBAL_SETTINGS_KEY = "fun_casino_global_settings";

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { supabaseUser, profile, loading: supabaseLoading, login: supabaseLogin, logout: supabaseLogout, fetchProfile } = useSupabaseAuth();
  const [user, setUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]); // Renamed to avoid conflict with `user`
  const [globalSettings, setGlobalSettings] = useState<GlobalGameSettings>(() => {
    const storedSettings = localStorage.getItem(LOCAL_STORAGE_GLOBAL_SETTINGS_KEY);
    if (storedSettings) {
      return JSON.parse(storedSettings);
    }
    return { globalHouseEdge: 2 };
  });

  // Sync Supabase profile with local `user` state
  useEffect(() => {
    if (profile) {
      setUser({
        id: profile.id,
        email: profile.email || supabaseUser?.email || "",
        role: profile.role,
        balance: profile.balance,
        status: profile.status,
      });
    } else {
      setUser(null);
    }
  }, [profile, supabaseUser]);

  // Persist global settings to localStorage whenever the globalSettings state changes
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_GLOBAL_SETTINGS_KEY, JSON.stringify(globalSettings));
  }, [globalSettings]);

  const login = useCallback(async (email: string, password: string) => {
    await supabaseLogin(email, password);
  }, [supabaseLogin]);

  const logout = useCallback(async () => {
    await supabaseLogout();
  }, [supabaseLogout]);

  const updateBalance = useCallback(async (amount: number) => {
    if (!user) {
      toast.error("You must be logged in to update balance.");
      return false;
    }

    const newBalance = user.balance + amount;
    if (newBalance < 0) {
      toast.error("Insufficient funds.");
      return false;
    }

    const { error } = await supabase
      .from("profiles")
      .update({ balance: newBalance })
      .eq("id", user.id);

    if (error) {
      toast.error(`Failed to update balance: ${error.message}`);
      return false;
    }

    await fetchProfile(); // Re-fetch profile to update local state
    return true;
  }, [user, fetchProfile]);

  const getUsers = useCallback(async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, email, role, balance, status");

    if (error) {
      toast.error(`Failed to fetch users: ${error.message}`);
      return [];
    }
    setAllUsers(data as User[]);
    return data as User[];
  }, []);

  const addUser = useCallback(async (email: string, role: "player" | "admin", initialBalance: number, status: "active" | "banned") => {
    // Supabase Auth UI handles user creation, this function would typically be for admin to create users directly
    // For now, we'll simulate this or direct to signup.
    toast.info("User creation is handled via the Supabase Auth UI signup flow for now.");
    toast.info("Admin user creation directly will be implemented later.");
    return false;
  }, []);

  const updateUser = useCallback(async (id: string, email: string, role: "player" | "admin", balance: number, status: "active" | "banned") => {
    const { data, error } = await supabase
      .from("profiles")
      .update({ email, role, balance, status })
      .eq("id", id)
      .select();

    if (error) {
      toast.error(`Failed to update user: ${error.message}`);
      return false;
    }

    if (data && data.length > 0) {
      setAllUsers(prevUsers => prevUsers.map(u => u.id === id ? data[0] as User : u));
      if (user && user.id === id) {
        await fetchProfile(); // Update current user's profile if it's the logged-in user
      }
      toast.success(`User ${email} updated successfully.`);
      return true;
    }
    return false;
  }, [user, fetchProfile]);

  const deleteUser = useCallback(async (id: string) => {
    if (user && user.id === id) {
      toast.error("Cannot delete the currently logged-in user.");
      return false;
    }

    // First delete the profile, which will cascade delete the auth.users entry
    const { error: profileError } = await supabase
      .from("profiles")
      .delete()
      .eq("id", id);

    if (profileError) {
      toast.error(`Failed to delete user profile: ${profileError.message}`);
      return false;
    }

    setAllUsers(prevUsers => prevUsers.filter(u => u.id !== id));
    toast.success("User deleted successfully.");
    return true;
  }, [user]);

  const adjustUserBalance = useCallback(async (id: string, amount: number, reason: string) => {
    const { data: currentProfile, error: fetchError } = await supabase
      .from("profiles")
      .select("balance, email")
      .eq("id", id)
      .single();

    if (fetchError || !currentProfile) {
      toast.error(`Failed to fetch user for balance adjustment: ${fetchError?.message}`);
      return false;
    }

    const newBalance = currentProfile.balance + amount;
    if (newBalance < 0) {
      toast.error(`Cannot set negative balance for user ${currentProfile.email}.`);
      return false;
    }

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ balance: newBalance })
      .eq("id", id);

    if (updateError) {
      toast.error(`Failed to adjust balance: ${updateError.message}`);
      return false;
    }

    // Log the action (simulated)
    console.log(`Admin action: User ${currentProfile.email} balance adjusted by ${amount} for reason: ${reason}. New balance: ${newBalance}`);
    toast.success(`Balance for ${currentProfile.email} adjusted by ${amount}.`);

    // Update local state and current user if applicable
    setAllUsers(prevUsers => prevUsers.map(u => u.id === id ? { ...u, balance: newBalance } : u));
    if (user && user.id === id) {
      await fetchProfile();
    }
    return true;
  }, [user, fetchProfile]);

  const updateUserStatus = useCallback(async (id: string, newStatus: "active" | "banned") => {
    if (user && user.id === id && newStatus === "banned") {
      toast.error("Cannot ban the currently logged-in user.");
      return false;
    }

    const { data, error } = await supabase
      .from("profiles")
      .update({ status: newStatus })
      .eq("id", id)
      .select();

    if (error) {
      toast.error(`Failed to update user status: ${error.message}`);
      return false;
    }

    if (data && data.length > 0) {
      setAllUsers(prevUsers => prevUsers.map(u => u.id === id ? data[0] as User : u));
      if (user && user.id === id) {
        await fetchProfile();
      }
      toast.success(`User status for ${data[0].email} updated to ${newStatus}.`);
      return true;
    }
    return false;
  }, [user, fetchProfile]);

  const updateGlobalHouseEdge = useCallback((edge: number) => {
    setGlobalSettings(prevSettings => ({ ...prevSettings, globalHouseEdge: edge }));
    toast.success(`Global House Edge set to ${edge}%.`);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        users: allUsers,
        globalSettings,
        login,
        logout,
        updateBalance,
        getUsers,
        addUser,
        updateUser,
        deleteUser,
        adjustUserBalance,
        updateUserStatus,
        updateGlobalHouseEdge,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};