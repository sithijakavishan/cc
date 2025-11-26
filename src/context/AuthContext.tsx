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
import { Session } from "@supabase/supabase-js";

interface User {
  id: string;
  email: string;
  role: "player" | "admin";
  balance: number;
  status: "active" | "banned";
  first_name?: string;
  last_name?: string;
  avatar_url?: string;
}

interface GameSetting {
  id: string;
  name: string;
  house_edge: number;
  min_bet: number;
  max_bet: number;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  gameSettings: GameSetting[];
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateBalance: (amount: number) => Promise<boolean>;
  fetchUserProfile: () => Promise<void>;
  fetchGameSettings: () => Promise<void>;
  // Admin functions will be moved to specific admin components or edge functions
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [gameSettings, setGameSettings] = useState<GameSetting[]>([]);

  const fetchUserProfile = useCallback(async () => {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (authUser) {
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, avatar_url, balance, role, status")
        .eq("id", authUser.id)
        .single();

      if (error) {
        console.error("Error fetching profile:", error);
        toast.error("Failed to load user profile.");
        setUser(null);
      } else if (profile) {
        setUser({
          id: profile.id,
          email: authUser.email || "N/A",
          role: profile.role,
          balance: profile.balance,
          status: profile.status,
          first_name: profile.first_name,
          last_name: profile.last_name,
          avatar_url: profile.avatar_url,
        });
      }
    } else {
      setUser(null);
    }
  }, []);

  const fetchGameSettings = useCallback(async () => {
    const { data, error } = await supabase
      .from("games")
      .select("*");

    if (error) {
      console.error("Error fetching game settings:", error);
      toast.error("Failed to load game settings.");
    } else if (data) {
      setGameSettings(data);
    }
  }, []);

  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, currentSession) => {
        setSession(currentSession);
        setLoading(true);
        await fetchUserProfile();
        await fetchGameSettings();
        setLoading(false);
      }
    );

    // Initial load
    const loadInitialData = async () => {
      setLoading(true);
      const { data: { session: initialSession } } = await supabase.auth.getSession();
      setSession(initialSession);
      await fetchUserProfile();
      await fetchGameSettings();
      setLoading(false);
    };
    loadInitialData();

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [fetchUserProfile, fetchGameSettings]);

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      toast.error(`Login failed: ${error.message}`);
    } else {
      toast.success("Logged in successfully!");
    }
    setLoading(false);
  }, []);

  const logout = useCallback(async () => {
    setLoading(true);
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error(`Logout failed: ${error.message}`);
    } else {
      toast.info("You have been logged out.");
      setUser(null);
      setSession(null);
    }
    setLoading(false);
  }, []);

  const updateBalance = useCallback(async (amount: number): Promise<boolean> => {
    if (!user) {
      toast.error("You must be logged in to update balance.");
      return false;
    }

    const newBalance = user.balance + amount;
    if (newBalance < 0) {
      toast.error("Insufficient funds.");
      return false;
    }

    const { data, error } = await supabase
      .from("profiles")
      .update({ balance: newBalance })
      .eq("id", user.id)
      .select("balance")
      .single();

    if (error) {
      console.error("Error updating balance:", error);
      toast.error("Failed to update balance.");
      return false;
    }

    if (data) {
      setUser((prevUser) => prevUser ? { ...prevUser, balance: data.balance } : null);
      return true;
    }
    return false;
  }, [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        gameSettings,
        login,
        logout,
        updateBalance,
        fetchUserProfile,
        fetchGameSettings,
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