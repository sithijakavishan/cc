"use client";

import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useCallback,
} from "react";

interface User {
  id: string;
  email: string;
  role: "player" | "admin";
  balance: number;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => void;
  logout: () => void;
  updateBalance: (amount: number) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);

  const login = useCallback((email: string, password: string) => {
    // This is a simulated login. In a real app, you'd verify credentials.
    if (email === "admin@example.com" && password === "password") {
      setUser({
        id: "admin123",
        email: "admin@example.com",
        role: "admin",
        balance: 100000, // Admin starts with more FUN tokens
      });
    } else if (email === "player@example.com" && password === "password") {
      setUser({
        id: "player123",
        email: "player@example.com",
        role: "player",
        balance: 1000,
      });
    } else {
      console.error("Simulated login failed: Invalid credentials");
      // In a real app, you'd show a toast notification here
    }
  }, []);

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  const updateBalance = useCallback((amount: number) => {
    setUser((prevUser) => {
      if (!prevUser) return null;
      const newBalance = prevUser.balance + amount;
      if (newBalance < 0) {
        console.warn("Attempted to set negative balance. Balance remains 0.");
        return { ...prevUser, balance: 0 };
      }
      return { ...prevUser, balance: newBalance };
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, updateBalance }}>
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