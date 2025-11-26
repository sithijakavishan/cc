import { LayoutDashboard, Users, Settings, Gem, WalletCards, Bomb, Play, Diamond } from "lucide-react";

export const sidebarNavItems = [
  {
    section: "General",
    items: [
      {
        name: "Dashboard",
        href: "/",
        icon: LayoutDashboard,
      },
      // Removed Promotions tab
    ],
  },
  {
    section: "Casino",
    items: [
      {
        name: "Stake Originals",
        href: "/games",
        icon: Diamond,
      },
      {
        name: "Blackjack",
        href: "/blackjack",
        icon: WalletCards,
      },
      {
        name: "Mines",
        href: "/mines",
        icon: Bomb,
      },
      {
        name: "Baccarat",
        href: "/baccarat",
        icon: Gem,
      },
      {
        name: "Plinko",
        href: "/plinko",
        icon: Play,
      },
      // Add more casino games here
    ],
  },
  // You can add more sections like "Sports" if needed
];

export const stakeOriginals = [
  {
    id: "blackjack",
    name: "Blackjack",
    image: "/game-previews/blackjack-preview.png", // Updated image path
    players: "100+ playing",
    path: "/blackjack",
  },
  {
    id: "mines",
    name: "Mines",
    image: "/game-previews/mines-preview.png", // Updated image path
    players: "80+ playing",
    path: "/mines",
  },
  {
    id: "baccarat",
    name: "Baccarat",
    image: "/game-previews/baccarat-preview.png", // Updated image path
    players: "60+ playing",
    path: "/baccarat",
  },
  {
    id: "plinko",
    name: "Plinko",
    image: "/game-previews/plinko-preview.png", // Updated image path
    players: "120+ playing",
    path: "/plinko",
  },
  {
    id: "crash",
    name: "Crash",
    image: "/game-previews/crash-preview.png", // Updated image path
    players: "150+ playing",
    path: "/crash",
  },
];

// Removed slotsGames and providers exports