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
import { supabase } from "@/integrations/supabase/client"; // Import Supabase client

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
  users: User[];
  globalSettings: GlobalGameSettings;
  login: (email: string, password: string) => void;
  logout: () => void;
  updateBalance: (amount: number) => void;
  getUsers: () => User[];
  addUser: (email: string, role: "player" | "admin", initialBalance: number, status: "active" | "banned") => boolean;
  updateUser: (id: string, email: string, role: "player" | "admin", balance: number, status: "active" | "banned") => boolean;
  deleteUser: (id: string) => boolean;
  adjustUserBalance: (id: string, amount: number, reason: string) => boolean;
  updateUserStatus: (id: string, status: "active" | "banned") => boolean;
  // Removed updateGlobalHouseEdge from context
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_USERS_KEY = "fun_casino_users";
const LOCAL_STORAGE_CURRENT_USER_KEY = "fun_casino_current_user";
// Removed LOCAL_STORAGE_GLOBAL_SETTINGS_KEY

const generateUniqueId = () => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [users, setUsers] = useState<User[]>(() => {
    const storedUsers = localStorage.getItem(LOCAL_STORAGE_USERS_KEY);
    if (storedUsers) {
      return JSON.parse(storedUsers);
    }
    return [
      { id: generateUniqueId(), email: "admin@example.com", role: "admin", balance: 100000, status: "active" },
      { id: generateUniqueId(), email: "player@example.com", role: "player", balance: 1000, status: "active" },
    ];
  });

  const [user, setUser] = useState<User | null>(() => {
    const storedCurrentUser = localStorage.getItem(LOCAL_STORAGE_CURRENT_USER_KEY);
    return storedCurrentUser ? JSON.parse(storedCurrentUser) : null;
  });

  const [globalSettings, setGlobalSettings] = useState<GlobalGameSettings>({ globalHouseEdge: 2 }); // Default value, will be fetched

  // Fetch global settings from Supabase on mount
  useEffect(() => {
    const fetchGlobalSettings = async () => {
      const { data, error } = await supabase
        .from('game_settings')
        .select('global_house_edge')
        .single();

      if (error) {
        console.error("Error fetching global game settings:", error);
        toast.error("Failed to load global game settings.");
      } else if (data) {
        setGlobalSettings({ globalHouseEdge: data.global_house_edge });
      }
    };
    fetchGlobalSettings();
  }, []); // Empty dependency array means this runs once on mount

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_USERS_KEY, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (user) {
      localStorage.setItem(LOCAL_STORAGE_CURRENT_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(LOCAL_STORAGE_CURRENT_USER_KEY);
    }
  }, [user]);

  const login = useCallback((email: string, password: string) => {
    const foundUser = users.find(u => u.email === email && password === "password");

    if (foundUser) {
      if (foundUser.status === "banned") {
        toast.error("Your account has been banned.");
        return false;
      }
      setUser(foundUser);
      toast.success(`Welcome, ${foundUser.email}!`);
      return true;
    } else {
      toast.error("Simulated login failed: Invalid credentials");
      return false;
    }
  }, [users]);

  const logout = useCallback(() => {
    setUser(null);
    toast.info("You have been logged out.");
  }, []);

  const updateBalance = useCallback((amount: number) => {
    setUser((prevUser) => {
      if (!prevUser) return null;
      const newBalance = prevUser.balance + amount;
      if (newBalance < 0) {
        toast.error("Insufficient funds.");
        return prevUser;
      }
      setUsers(currentUsers =>
        currentUsers.map(u =>
          u.id === prevUser.id ? { ...u, balance: newBalance } : u
        )
      );
      return { ...prevUser, balance: newBalance };
    });
  }, []);

  const getUsers = useCallback(() => {
    return users;
  }, [users]);

  const addUser = useCallback((email: string, role: "player" | "admin", initialBalance: number, status: "active" | "banned") => {
    if (users.some(u => u.email === email)) {
      toast.error("User with this email already exists.");
      return false;
    }
    const newUser: User = {
      id: generateUniqueId(),
      email,
      role,
      balance: initialBalance,
      status,
    };
    setUsers(prevUsers => [...prevUsers, newUser]);
    toast.success(`User ${email} created successfully.`);
    return true;
  }, [users]);

  const updateUser = useCallback((id: string, email: string, role: "player" | "admin", balance: number, status: "active" | "banned") => {
    const userExists = users.some(u => u.email === email && u.id !== id);
    if (userExists) {
      toast.error("Another user with this email already exists.");
      return false;
    }

    setUsers(prevUsers =>
      prevUsers.map(u =>
        u.id === id ? { ...u, email, role, balance, status } : u
      )
    );
    setUser(prevUser => (prevUser && prevUser.id === id) ? { ...prevUser, email, role, balance, status } : prevUser);
    toast.success(`User ${email} updated successfully.`);
    return true;
  }, [users]);

  const deleteUser = useCallback((id: string) => {
    if (user && user.id === id) {
      toast.error("Cannot delete the currently logged-in user.");
      return false;
    }
    setUsers(prevUsers => prevUsers.filter(u => u.id !== id));
    toast.success("User deleted successfully.");
    return true;
  }, [users, user]);

  const adjustUserBalance = useCallback((id: string, amount: number, reason: string) => {
    setUsers(prevUsers =>
      prevUsers.map(u => {
        if (u.id === id) {
          const newBalance = u.balance + amount;
          if (newBalance < 0) {
            toast.error(`Cannot set negative balance for user ${u.email}.`);
            return u;
          }
          console.log(`Admin action: User ${u.email} balance adjusted by ${amount} for reason: ${reason}. New balance: ${newBalance}`);
          toast.success(`Balance for ${u.email} adjusted by ${amount}.`);
          if (user && user.id === id) {
            setUser(prevUser => (prevUser ? { ...prevUser, balance: newBalance } : null));
          }
          return { ...u, balance: newBalance };
        }
        return u;
      })
    );
    return true;
  }, [user]);

  const updateUserStatus = useCallback((id: string, newStatus: "active" | "banned") => {
    if (user && user.id === id && newStatus === "banned") {
      toast.error("Cannot ban the currently logged-in user.");
      return false;
    }
    setUsers(prevUsers =>
      prevUsers.map(u =>
        u.id === id ? { ...u, status: newStatus } : u
      )
    );
    setUser(prevUser => (prevUser && prevUser.id === id) ? { ...prevUser, status: newStatus } : prevUser);
    toast.success(`User status for ${users.find(u => u.id === id)?.email} updated to ${newStatus}.`);
    return true;
  }, [users, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        users,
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