"use client";

import React from "react"; // Removed useEffect as it's no longer needed
import { useNavigate } from "react-router-dom"; // useNavigate is still needed for the component, but not directly used in this file after removing useEffect
import { Auth } from "@supabase/auth-ui-react";
import { ThemeSupa } from "@supabase/auth-ui-shared";
import { supabase } from "@/integrations/supabase/client";
import { useSupabaseAuth } from "@/context/SupabaseAuthProvider";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const Login = () => {
  const { supabaseUser, loading } = useSupabaseAuth();
  const navigate = useNavigate(); // Keep navigate, though not directly used here anymore

  // The useEffect for redirecting is removed.
  // The SupabaseAuthProvider now handles all authentication-based redirects.

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-64px)]">
        <p className="text-xl text-muted-foreground">Loading authentication...</p>
      </div>
    );
  }

  // If supabaseUser is already present and not loading, it means the SupabaseAuthProvider
  // has already redirected the user away from /login, so this component won't be rendered.
  // This check is technically redundant here but harmless.
  if (supabaseUser) {
    return null; 
  }

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-64px)]">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Login / Sign Up</CardTitle>
          <CardDescription>
            Access the FUN Casino with your Supabase account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Auth
            supabaseClient={supabase}
            providers={[]} // No third-party providers for now
            appearance={{
              theme: ThemeSupa,
              variables: {
                default: {
                  colors: {
                    brand: 'hsl(var(--primary))',
                    brandAccent: 'hsl(var(--primary-foreground))',
                    inputBackground: 'hsl(var(--input))',
                    inputBorder: 'hsl(var(--border))',
                    inputBorderHover: 'hsl(var(--ring))',
                    inputBorderFocus: 'hsl(var(--ring))',
                    inputText: 'hsl(var(--foreground))',
                    defaultButtonBackground: 'hsl(var(--secondary))',
                    defaultButtonBackgroundHover: 'hsl(var(--secondary-foreground))',
                    defaultButtonBorder: 'hsl(var(--border))',
                    defaultButtonText: 'hsl(var(--secondary-foreground))',
                    dividerBackground: 'hsl(var(--border))',
                    anchorText: 'hsl(var(--primary))',
                    anchorTextHover: 'hsl(var(--primary-foreground))',
                  },
                },
              },
            }}
            theme="dark" // Use dark theme to match app
            redirectTo={window.location.origin + "/"} // Redirect to home after auth
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;