"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";
import { Session, User as SupabaseUser } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate, useLocation } from "react-router-dom";
import { toast } from "sonner";

interface UserProfile {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  balance: number;
  role: "player" | "admin";
  status: "active" | "banned";
}

interface SupabaseAuthContextType {
  session: Session | null;
  supabaseUser: SupabaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ error: string | null }>;
  logout: () => Promise<{ error: string | null }>;
  fetchProfile: () => Promise<void>;
}

const SupabaseAuthContext = createContext<SupabaseAuthContextType | undefined>(undefined);

export const SupabaseAuthProvider = ({ children }: { children: ReactNode }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  const fetchProfile = useCallback(async (userId?: string) => {
    const idToFetch = userId || supabaseUser?.id;
    if (!idToFetch) {
      setProfile(null);
      return;
    }
    const { data, error } = await supabase
      .from("profiles")
      .select("id, first_name, last_name, avatar_url, balance, role, status")
      .eq("id", idToFetch)
      .single();

    if (error) {
      console.error("Error fetching profile:", error.message);
      setProfile(null);
    } else if (data) {
      setProfile(data as UserProfile);
    }
  }, [supabaseUser]);

  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, currentSession) => {
        setSession(currentSession);
        setSupabaseUser(currentSession?.user || null);
        setLoading(false);

        if (currentSession?.user) {
          await fetchProfile(currentSession.user.id);
          if (location.pathname === "/login") {
            navigate("/");
          }
        } else {
          setProfile(null);
          if (location.pathname !== "/login") {
            navigate("/login");
          }
        }
      }
    );

    // Initial session check
    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      setSession(initialSession);
      setSupabaseUser(initialSession?.user || null);
      if (initialSession?.user) {
        fetchProfile(initialSession.user.id).then(() => setLoading(false));
      } else {
        setLoading(false);
        if (location.pathname !== "/login") {
          navigate("/login");
        }
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, [fetchProfile, navigate, location.pathname]);

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return { error: error.message };
    }
    toast.success("Logged in successfully!");
    return { error: null };
  }, []);

  const logout = useCallback(async () => {
    setLoading(true);
    const { error } = await supabase.auth.signOut();
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return { error: error.message };
    }
    toast.info("Logged out.");
    setProfile(null); // Clear profile on logout
    return { error: null };
  }, []);

  return (
    <SupabaseAuthContext.Provider
      value={{ session, supabaseUser, profile, loading, login, logout, fetchProfile }}
    >
      {children}
    </SupabaseAuthContext.Provider>
  );
};

export const useSupabaseAuth = () => {
  const context = useContext(SupabaseAuthContext);
  if (context === undefined) {
    throw new Error("useSupabaseAuth must be used within a SupabaseAuthProvider");
  }
  return context;
};