import { LayoutDashboard, Users, Settings, Gem, WalletCards, Bomb, Play, Dice5, Diamond } from "lucide-react";

export const sidebarNavItems = [
  {
    section: "General",
    items: [
      {
        name: "Dashboard",
        href: "/",
        icon: LayoutDashboard,
      },
      {
        name: "Promotions",
        href: "/promotions",
        icon: Gem,
      },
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
  {
    id: "dice",
    name: "Dice",
    image: "/placeholder.svg",
    players: "90+ playing",
    path: "/dice",
    gradient: "from-blue-400 to-indigo-600",
  },
  {
    id: "limbo",
    name: "Limbo",
    image: "/placeholder.svg",
    players: "75+ playing",
    path: "/limbo",
    gradient: "from-cyan-400 to-blue-600",
  },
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
  {
    id: "sweet-bonanza",
    name: "Sweet Bonanza",
    image: "/placeholder.svg",
    players: "200+ playing",
    path: "/slots/sweet-bonanza",
  },
  {
    id: "gates-of-olympus",
    name: "Gates of Olympus",
    image: "/placeholder.svg",
    players: "180+ playing",
    path: "/slots/gates-of-olympus",
  },
  {
    id: "wanted-dead-or-a-wild",
    name: "Wanted Dead or a Wild",
    image: "/placeholder.svg",
    players: "150+ playing",
    path: "/slots/wanted-dead-or-a-wild",
  },
  {
    id: "sugar-rush",
    name: "Sugar Rush",
    image: "/placeholder.svg",
    players: "130+ playing",
    path: "/slots/sugar-rush",
  },
  {
    id: "the-dog-house",
    name: "The Dog House",
    image: "/placeholder.svg",
    players: "110+ playing",
    path: "/slots/the-dog-house",
  },
  {
    id: "fruit-party",
    name: "Fruit Party",
    image: "/placeholder.svg",
    players: "90+ playing",
    path: "/slots/fruit-party",
  },
];

export const providers = [
  { id: "pragmatic-play", name: "Pragmatic Play", logo: "/placeholder.svg" },
  { id: "hacksaw-gaming", name: "Hacksaw Gaming", logo: "/placeholder.svg" },
  { id: "relax-gaming", name: "Relax Gaming", logo: "/placeholder.svg" },
  { id: "netent", name: "NetEnt", logo: "/placeholder.svg" },
  { id: "red-tiger", name: "Red Tiger", logo: "/placeholder.svg" },
  { id: "push-gaming", name: "Push Gaming", logo: "/placeholder.svg" },
];