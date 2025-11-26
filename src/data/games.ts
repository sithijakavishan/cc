import { Dice5, Gem, Bomb, Play, WalletCards, LayoutGrid, Sparkles, Trophy, Users, Clock, Star, ShieldCheck, Gift, Table, CircleDollarSign, BarChart3, Handshake } from "lucide-react";

export const stakeOriginals = [
  {
    id: "dice",
    name: "Dice",
    image: "/placeholder.svg", // Replace with actual image paths
    players: "4,163 playing",
    path: "/dice", // Assuming a dice game exists or will be created
    icon: Dice5,
    gradient: "from-blue-500 to-cyan-500",
  },
  {
    id: "crash",
    name: "Crash",
    image: "/placeholder.svg",
    players: "2,232 playing",
    path: "/crash",
    icon: Play, // Placeholder icon
    gradient: "from-yellow-500 to-orange-500",
  },
  {
    id: "plinko",
    name: "Plinko",
    image: "/placeholder.svg",
    players: "2,486 playing",
    path: "/plinko",
    icon: Play,
    gradient: "from-purple-500 to-pink-500",
  },
  {
    id: "mines",
    name: "Mines",
    image: "/placeholder.svg",
    players: "5,942 playing",
    path: "/mines",
    icon: Bomb,
    gradient: "from-green-500 to-emerald-500",
  },
  {
    id: "limbo",
    name: "Limbo",
    image: "/placeholder.svg",
    players: "3,990 playing",
    path: "/limbo",
    icon: Gem, // Placeholder icon
    gradient: "from-orange-500 to-red-500",
  },
  {
    id: "keno",
    name: "Keno",
    image: "/placeholder.svg",
    players: "1,715 playing",
    path: "/keno",
    icon: Dice5, // Placeholder icon
    gradient: "from-indigo-500 to-purple-500",
  },
  {
    id: "hilo",
    name: "Hilo",
    image: "/placeholder.svg",
    players: "1,109 playing",
    path: "/hilo",
    icon: WalletCards, // Placeholder icon
    gradient: "from-teal-500 to-green-500",
  },
  {
    id: "blackjack",
    name: "Blackjack",
    image: "/placeholder.svg",
    players: "1,237 playing",
    path: "/blackjack",
    icon: WalletCards,
    gradient: "from-gray-500 to-gray-700",
  },
];

export const slotsGames = [
  {
    id: "sweet-bonanza",
    name: "Sweet Bonanza",
    image: "/placeholder.svg",
    players: "461 playing",
    path: "/slots/sweet-bonanza",
  },
  {
    id: "duel-at-dawn",
    name: "Duel at Dawn",
    image: "/placeholder.svg",
    players: "458 playing",
    path: "/slots/duel-at-dawn",
  },
  {
    id: "gates-of-olympus",
    name: "Gates of Olympus",
    image: "/placeholder.svg",
    players: "294 playing",
    path: "/slots/gates-of-olympus",
  },
  {
    id: "wanted-dead-or-a-wild",
    name: "Wanted Dead or a Wild",
    image: "/placeholder.svg",
    players: "301 playing",
    path: "/slots/wanted-dead-or-a-wild",
  },
  {
    id: "gates-of-olympus-xmas",
    name: "Gates of Olympus Xmas",
    image: "/placeholder.svg",
    players: "594 playing",
    path: "/slots/gates-of-olympus-xmas",
  },
  {
    id: "le-pharaoh",
    name: "Le Pharaoh",
    image: "/placeholder.svg",
    players: "204 playing",
    path: "/slots/le-pharaoh",
  },
  {
    id: "sugar-rush",
    name: "Sugar Rush",
    image: "/placeholder.svg",
    players: "329 playing",
    path: "/slots/sugar-rush",
  },
];

export const providers = [
  { id: "pragmatic-play", name: "Pragmatic Play", logo: "/placeholder.svg" },
  { id: "evolution", name: "Evolution", logo: "/placeholder.svg" },
  { id: "hacksaw", name: "Hacksaw", logo: "/placeholder.svg" },
  { id: "nolimit-city", name: "Nolimit City", logo: "/placeholder.svg" },
  { id: "playn-go", name: "Play'n GO", logo: "/placeholder.svg" },
  { id: "push-gaming", name: "Push Gaming", logo: "/placeholder.svg" },
  { id: "relax", name: "Relax", logo: "/placeholder.svg" },
];

export const sidebarNavItems = [
  {
    section: "General",
    items: [
      { name: "Favourites", href: "/favourites", icon: Star },
      { name: "Recent", href: "/recent", icon: Clock },
      { name: "Challenges", href: "/challenges", icon: Trophy },
      { name: "My Bets", href: "/my-bets", icon: WalletCards },
    ],
  },
  {
    section: "Games",
    items: [
      { name: "Lobby", href: "/", icon: LayoutGrid },
      { name: "Stake Originals", href: "/games", icon: Sparkles },
      { name: "Stake Exclusives", href: "/exclusives", icon: ShieldCheck },
      { name: "Slots", href: "/slots", icon: Gem },
      { name: "Live Casino", href: "/live-casino", icon: Users },
      { name: "Game Shows", href: "/game-shows", icon: BarChart3 },
      { name: "New Releases", href: "/new-releases", icon: Gift },
      { name: "Stake Poker", href: "/poker", icon: WalletCards },
      { name: "Bonus Buy", href: "/bonus-buy", icon: CircleDollarSign },
      { name: "Enhanced RTP", href: "/enhanced-rtp", icon: BarChart3 },
      { name: "Table Games", href: "/table-games", icon: Table },
      { name: "Blackjack", href: "/blackjack", icon: WalletCards },
      { name: "Baccarat", href: "/baccarat", icon: WalletCards },
      { name: "Roulette", href: "/roulette", icon: Dice5 },
    ],
  },
  {
    section: "Promotions",
    items: [
      { name: "Promotions", href: "/promotions", icon: Gift },
      { name: "Affiliate", href: "/affiliate", icon: Handshake },
    ],
  },
];