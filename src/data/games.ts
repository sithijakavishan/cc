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
    image: "/placeholder.svg", // Replace with actual image path
    players: "100+ playing",
    path: "/blackjack",
    gradient: "from-green-400 to-emerald-600",
  },
  {
    id: "mines",
    name: "Mines",
    image: "/placeholder.svg", // Replace with actual image path
    players: "80+ playing",
    path: "/mines",
    gradient: "from-yellow-400 to-orange-600",
  },
  {
    id: "baccarat",
    name: "Baccarat",
    image: "/placeholder.svg", // Replace with actual image path
    players: "60+ playing",
    path: "/baccarat",
    gradient: "from-red-400 to-purple-600",
  },
  {
    id: "plinko",
    name: "Plinko",
    image: "/placeholder.svg", // Replace with actual image path
    players: "120+ playing",
    path: "/plinko",
    gradient: "from-purple-400 to-pink-600",
  },
  // Removed Dice game
  // Removed Limbo game
  {
    id: "roulette",
    name: "Roulette",
    image: "/placeholder.svg",
    players: "110+ playing",
    path: "/roulette",
    gradient: "from-gray-400 to-gray-600",
  },
  {
    id: "crash",
    name: "Crash",
    image: "/placeholder.svg",
    players: "150+ playing",
    path: "/crash",
    gradient: "from-pink-400 to-red-600",
  },
];

export const slotsGames = [
  // All slots games removed
];

export const providers = [
  { id: "pragmatic-play", name: "Pragmatic Play", logo: "/placeholder.svg" },
  { id: "hacksaw-gaming", name: "Hacksaw Gaming", logo: "/placeholder.svg" },
  { id: "relax-gaming", name: "Relax Gaming", logo: "/placeholder.svg" },
  { id: "netent", name: "NetEnt", logo: "/placeholder.svg" },
  { id: "red-tiger", name: "Red Tiger", logo: "/placeholder.svg" },
  { id: "push-gaming", name: "Push Gaming", logo: "/placeholder.svg" },
];