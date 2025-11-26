"use client";

import React from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface ProviderLogosProps {
  providers: Array<{
    id: string;
    name: string;
    logo: string; // Path to logo image
  }>;
}

const ProviderLogos = ({ providers }: ProviderLogosProps) => {
  return (
    <section className="mb-8">
      <h2 className="text-xl font-bold text-foreground mb-4">Providers</h2>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
        {providers.map((provider) => (
          <Link key={provider.id} to={`/provider/${provider.id}`} className="block">
            <div className={cn(
              "flex items-center justify-center h-16 bg-card rounded-md border border-border",
              "transition-all duration-200 ease-in-out hover:border-primary hover:shadow-md"
            )}>
              {provider.logo === "/placeholder.svg" ? (
                <span className="text-muted-foreground text-sm font-medium">{provider.name}</span>
              ) : (
                <img src={provider.logo} alt={provider.name} className="max-h-10 max-w-[80%] object-contain" />
              )}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
};

export default ProviderLogos;