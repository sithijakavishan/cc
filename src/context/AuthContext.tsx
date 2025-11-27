"use client";

import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useCallback,
  useEffect,
} from "react";
import { toast } from "sonner"; // Using sonner for toasts

interface User {
  id: string;
  email: string;
  role: "player" | "admin";
  balance: number;
  status: "active" | "banned"; // Added user status
}

interface GlobalGameSettings {
  globalHouseEdge: number; // Percentage, e.g., 2 for 2%
  // Add other global settings here as needed, e.g., rngOverride, payoutMultipliers
}

interface AuthContextType {
  user: User | null;
  users: User[]; // Added to manage all users
  globalSettings: GlobalGameSettings; // New: Global game settings
  login: (email: string, password: string) => void;
  logout: () => void;
  updateBalance: (amount: number) => void; // For the currently logged-in user
  getUsers: () => User[];
  addUser: (email: string, role: "player" | "admin", initialBalance: number, status: "active" | "banned") => boolean;
  updateUser: (id: string, email: string, role: "player" | "admin", balance: number, status: "active" | "banned") => boolean;
  deleteUser: (id: string) => boolean;
  adjustUserBalance: (id: string, amount: number, reason: string) => boolean;
  updateUserStatus: (id: string, status: "active" | "banned") => boolean; // New function to update status
  updateGlobalHouseEdge: (edge: number) => void; // New: Function to update global house edge
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_USERS_KEY = "leo_bets_users";
const LOCAL_STORAGE_CURRENT_USER_KEY = "leo_bets_current_user";
const LOCAL_STORAGE_GLOBAL_SETTINGS_KEY = "leo_bets_global_settings"; // New: Key for global settings

const generateUniqueId = () => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [users, setUsers] = useState<User[]>(() => {
    const storedUsers = localStorage.getItem(LOCAL_STORAGE_USERS_KEY);
    if (storedUsers) {
      return JSON.parse(storedUsers);
    }
    // Initialize with default admin and player if no users exist
    return [
      { id: generateUniqueId(), email: "admin@example.com", role: "admin", balance: 100000, status: "active" },
      { id: generateUniqueId(), email: "player@example.com", role: "player", balance: 1000, status: "active" },
    ];
  });

  const [user, setUser] = useState<User | null>(() => {
    const storedCurrentUser = localStorage.getItem(LOCAL_STORAGE_CURRENT_USER_KEY);
    return storedCurrentUser ? JSON.parse(storedCurrentUser) : null;
  });

  const [globalSettings, setGlobalSettings] = useState<GlobalGameSettings>(() => {
    const storedSettings = localStorage.getItem(LOCAL_STORAGE_GLOBAL_SETTINGS_KEY);
    if (storedSettings) {
      return JSON.parse(storedSettings);
    }
    return { globalHouseEdge: 2 }; // Default global house edge 2%
  });

  // Persist users to localStorage whenever the users state changes
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_USERS_KEY, JSON.stringify(users));
  }, [users]);

  // Persist current user to localStorage whenever the user state changes
  useEffect(() => {
    if (user) {
      localStorage.setItem(LOCAL_STORAGE_CURRENT_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(LOCAL_STORAGE_CURRENT_USER_KEY);
    }
  }, [user]);

  // Persist global settings to localStorage whenever the globalSettings state changes
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_GLOBAL_SETTINGS_KEY, JSON.stringify(globalSettings));
  }, [globalSettings]);

  const login = useCallback((email: string, password: string) => {
    // In a real app, you'd verify credentials securely.
    // For simulation, we just check email and a hardcoded password.
    const foundUser = users.find(u => u.email === email && password === "password"); // Simplified password check

    if (foundUser) {
      if (foundUser.status === "banned") {
        toast.error("Your account has been banned.");
        return false;
      }
      setUser(foundUser);
      toast.success(`Welcome to Leo Bets, ${foundUser.email}!`);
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
        return prevUser; // Prevent negative balance for current user
      }
      // Also update the user in the global users list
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
    // If the updated user is the currently logged-in user, update their state too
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
            return u; // Prevent negative balance
          }
          // Log the action (simulated)
          console.log(`Admin action: User ${u.email} balance adjusted by ${amount} for reason: ${reason}. New balance: ${newBalance}`);
          toast.success(`Balance for ${u.email} adjusted by ${amount}.`);
          // If the adjusted user is the currently logged-in user, update their state too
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
    // If the updated user is the currently logged-in user, update their state too
    setUser(prevUser => (prevUser && prevUser.id === id) ? { ...prevUser, status: newStatus } : prevUser);
    toast.success(`User status for ${users.find(u => u.id === id)?.email} updated to ${newStatus}.`);
    return true;
  }, [users, user]);

  const updateGlobalHouseEdge = useCallback((edge: number) => {
    setGlobalSettings(prevSettings => ({ ...prevSettings, globalHouseEdge: edge }));
    toast.success(`Global House Edge set to ${edge}%.`);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        users,
        globalSettings, // Provide global settings
        login,
        logout,
        updateBalance,
        getUsers,
        addUser,
        updateUser,
        deleteUser,
        adjustUserBalance,
        updateUserStatus,
        updateGlobalHouseEdge, // Provide update function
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