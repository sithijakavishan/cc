"use client";

import React from "react";
import { Outlet } from "react-router-dom";
import Navbar from "./Navbar";
import { MadeWithDyad } from "./made-with-dyad";

const Layout = () => {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-grow container mx-auto p-4">
        <Outlet />
      </main>
      <footer className="bg-primary text-primary-foreground p-4 text-center text-sm">
        <p className="mb-2">
          This is a simulation for entertainment and testing. No real value. Not a gambling site.
        </p>
        <MadeWithDyad />
      </footer>
    </div>
  );
};

export default Layout;