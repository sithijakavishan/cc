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

// New interface to correctly type the joined email from auth.users
interface ProfileWithAuthEmail {
  id: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  balance: number;
  role: "player" | "admin";
  status: "active" | "banned";
  email: { email: string }[] | null; // Changed to array of objects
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
  const [loading, setLoading] = useState(true); // Set to true initially
  const [gameSettings, setGameSettings] = useState<GameSetting[]>([]);

  const fetchUserProfile = useCallback(async () => {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (authUser) {
      // Attempt to fetch profile with email from auth.users via join
      const { data: profileData, error } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, avatar_url, balance, role, status, email:auth_users(email)")
        .eq("id", authUser.id)
        .single<ProfileWithAuthEmail>(); // Explicitly type the returned data

      if (error && error.code !== 'PGRST116') { // PGRST116 means 'no rows found'
        console.error("Error fetching profile:", error);
        toast.error("Failed to load user profile.");
        setUser(null);
      } else if (profileData) {
        setUser({
          id: profileData.id,
          email: profileData.email?.[0]?.email || authUser.email || "N/A", // Access .email property from array
          role: profileData.role,
          balance: profileData.balance,
          status: profileData.status,
          first_name: profileData.first_name,
          last_name: profileData.last_name,
          avatar_url: profileData.avatar_url,
        });
      } else if (!profileData && error?.code === 'PGRST116') { // No profile found, create one
        console.warn(`Profile not found for user ${authUser.id}. Creating a default profile.`);
        const { data: newProfile, error: createError } = await supabase
          .from("profiles")
          .insert({
            id: authUser.id,
            first_name: authUser.user_metadata?.first_name || null,
            last_name: authUser.user_metadata?.last_name || null,
            balance: 1000, // Default balance
            role: "player", // Default role
            status: "active", // Default status
          })
          .select("id, first_name, last_name, avatar_url, balance, role, status")
          .single();

        if (createError) {
          console.error("Error creating default profile:", createError);
          toast.error("Failed to create default user profile.");
          setUser(null);
        } else if (newProfile) {
          toast.success("Default profile created for your account.");
          setUser({
            id: newProfile.id,
            email: authUser.email || "N/A",
            role: newProfile.role,
            balance: newProfile.balance,
            status: newProfile.status,
            first_name: newProfile.first_name,
            last_name: newProfile.last_name,
            avatar_url: newProfile.avatar_url,
          });
        }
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
    // Initial load function
    const loadInitialData = async () => {
      // loading is already true from initial state
      const { data: { session: initialSession } } = await supabase.auth.getSession();
      setSession(initialSession);
      await fetchUserProfile();
      await fetchGameSettings();
      setLoading(false); // End loading after initial check
    };
    loadInitialData();

    // Listener for subsequent auth state changes
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, currentSession) => {
        // Only update session and refetch profile/settings.
        // The main 'loading' state is for the initial app load.
        // Individual actions (login/logout) will manage their own loading states or rely on the global 'loading' being false.
        setSession(currentSession);
        await fetchUserProfile();
        await fetchGameSettings();
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [fetchUserProfile, fetchGameSettings]);

  const login = useCallback(async (email: string, password: string) => {
    // This loading state is specific to the login action
    const loginToastId = toast.loading("Logging in...");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      toast.error(`Login failed: ${error.message}`, { id: loginToastId });
    } else {
      toast.success("Logged in successfully!", { id: loginToastId });
    }
  }, []);

  const logout = useCallback(async () => {
    const logoutToastId = toast.loading("Logging out...");
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast.error(`Logout failed: ${error.message}`, { id: logoutToastId });
    } else {
      toast.info("You have been logged out.", { id: logoutToastId });
      setUser(null);
      setSession(null);
    }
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