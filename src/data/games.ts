import { Dice5, Gem, Bomb, Play, WalletCards, LayoutGrid, Sparkles, Trophy, Users, Clock, Star, ShieldCheck, Gift, Table, CircleDollarSign, BarChart3, Handshake } from "lucide-react";

export const stakeOriginals = [
  {
    id: "dice",
    name: "Dice",
    image: "/images/dice.webp", // Updated image path
    players: "4,163 playing",
    path: "/dice", // Assuming a dice game exists or will be created
    icon: Dice5,
    gradient: "from-blue-500 to-cyan-500",
  },
  {
    id: "crash",
    name: "Crash",
    image: "/images/crash.webp", // Updated image path
    players: "2,232 playing",
    path: "/crash",
    icon: Play, // Placeholder icon
    gradient: "from-yellow-500 to-orange-500",
  },
  {
    id: "plinko",
    name: "Plinko",
    image: "/images/plinko.webp", // Updated image path
    players: "2,486 playing",
    path: "/plinko",
    icon: Play,
    gradient: "from-purple-500 to-pink-500",
  },
  {
    id: "mines",
    name: "Mines",
    image: "/images/mines.webp", // Updated image path
    players: "5,942 playing",
    path: "/mines",
    icon: Bomb,
    gradient: "from-green-500 to-emerald-500",
  },
  {
    id: "limbo",
    name: "Limbo",
    image: "/images/limbo.webp", // Updated image path
    players: "3,990 playing",
    path: "/limbo",
    icon: Gem, // Placeholder icon
    gradient: "from-orange-500 to-red-500",
  },
  {
    id: "keno",
    name: "Keno",
    image: "/images/keno.webp", // Updated image path
    players: "1,715 playing",
    path: "/keno",
    icon: Dice5, // Placeholder icon
    gradient: "from-indigo-500 to-purple-500",
  },
  {
    id: "hilo",
    name: "Hilo",
    image: "/images/hilo.webp", // Updated image path
    players: "1,109 playing",
    path: "/hilo",
    icon: WalletCards, // Placeholder icon
    gradient: "from-teal-500 to-green-500",
  },
  {
    id: "blackjack",
    name: "Blackjack",
    image: "/images/blackjack.webp", // Updated image path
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
    image: "/images/sweet-bonanza.webp", // Updated image path
    players: "461 playing",
    path: "/slots/sweet-bonanza",
  },
  {
    id: "duel-at-dawn",
    name: "Duel at Dawn",
    image: "/images/duel-at-dawn.webp", // Updated image path
    players: "458 playing",
    path: "/slots/duel-at-dawn",
  },
  {
    id: "gates-of-olympus",
    name: "Gates of Olympus",
    image: "/images/gates-of-olympus.webp", // Updated image path
    players: "294 playing",
    path: "/slots/gates-of-olympus",
  },
  {
    id: "wanted-dead-or-a-wild",
    name: "Wanted Dead or a Wild",
    image: "/images/wanted-dead-or-a-wild.webp", // Updated image path
    players: "301 playing",
    path: "/slots/wanted-dead-or-a-wild",
  },
  {
    id: "gates-of-olympus-xmas",
    name: "Gates of Olympus Xmas",
    image: "/images/gates-of-olympus-xmas.webp", // Updated image path
    players: "594 playing",
    path: "/slots/gates-of-olympus-xmas",
  },
  {
    id: "le-pharaoh",
    name: "Le Pharaoh",
    image: "/images/le-pharaoh.webp", // Updated image path
    players: "204 playing",
    path: "/slots/le-pharaoh",
  },
  {
    id: "sugar-rush",
    name: "Sugar Rush",
    image: "/images/sugar-rush.webp", // Updated image path
    players: "329 playing",
    path: "/slots/sugar-rush",
  },
];

export const providers = [
  { id: "pragmatic-play", name: "Pragmatic Play", logo: "/images/pragmatic-play.webp" }, // Updated logo path
  { id: "evolution", name: "Evolution", logo: "/images/evolution.webp" }, // Updated logo path
  { id: "hacksaw", name: "Hacksaw", logo: "/images/hacksaw.webp" }, // Updated logo path
  { id: "nolimit-city", name: "Nolimit City", logo: "/images/nolimit-city.webp" }, // Updated logo path
  { id: "playn-go", name: "Play'n GO", logo: "/images/playn-go.webp" }, // Updated logo path
  { id: "push-gaming", name: "Push Gaming", logo: "/images/push-gaming.webp" }, // Updated logo path
  { id: "relax", name: "Relax", logo: "/images/relax.webp" }, // Updated logo path
];

export const sidebarNavItems = [
  {
    section: "General",
    items: [
      { name: "Favourites", href: "/favourites", icon: Star, disabled: true },
      { name: "Recent", href: "/recent", icon: Clock, disabled: true },
      { name: "Challenges", href: "/challenges", icon: Trophy, disabled: true },
      { name: "My Bets", href: "/my-bets", icon: WalletCards, disabled: true },
    ],
  },
  {
    section: "Games",
    items: [
      { name: "Lobby", href: "/", icon: LayoutGrid },
      { name: "Stake Originals", href: "/games", icon: Sparkles },
      { name: "Stake Exclusives", href: "/exclusives", icon: ShieldCheck, disabled: true },
      { name: "Slots", href: "/slots", icon: Gem, disabled: true }, // This will be handled by the /games route
      { name: "Live Casino", href: "/live-casino", icon: Users, disabled: true },
      { name: "Game Shows", href: "/game-shows", icon: BarChart3, disabled: true },
      { name: "New Releases", href: "/new-releases", icon: Gift, disabled: true },
      { name: "Stake Poker", href: "/poker", icon: WalletCards, disabled: true },
      { name: "Bonus Buy", href: "/bonus-buy", icon: CircleDollarSign, disabled: true },
      { name: "Enhanced RTP", href: "/enhanced-rtp", icon: BarChart3, disabled: true },
      { name: "Table Games", href: "/table-games", icon: Table, disabled: true },
      { name: "Blackjack", href: "/blackjack", icon: WalletCards },
      { name: "Baccarat", href: "/baccarat", icon: WalletCards },
      { name: "Roulette", href: "/roulette", icon: Dice5, disabled: true },
    ],
  },
  {
    section: "Promotions",
    items: [
      { name: "Promotions", href: "/promotions", icon: Gift, disabled: true },
      { name: "Affiliate", href: "/affiliate", icon: Handshake, disabled: true },
    ],
  },
];