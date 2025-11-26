import { LayoutDashboard, Users, Settings, Gem, WalletCards, Bomb, Play, Diamond, Rocket } from "lucide-react"; // Added Rocket icon

export const sidebarNavItems = [
  {
    section: "General",
    items: [
      {
        name: "Dashboard",
        href: "/",
        icon: LayoutDashboard,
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
      {
        name: "Crash", // Added Crash to sidebar
        href: "/crash",
        icon: Rocket,
      },
    ],
  },
];

export const stakeOriginals = [
  {
    id: "blackjack",
    name: "Blackjack",
    image: "/game-previews/blackjack-preview.png",
    players: "100+ playing",
    path: "/blackjack",
    gradient: "from-green-500 to-emerald-700",
  },
  {
    id: "mines",
    name: "Mines",
    image: "/game-previews/mines-preview.png",
    players: "80+ playing",
    path: "/mines",
    gradient: "from-yellow-500 to-orange-700",
  },
  {
    id: "baccarat",
    name: "Baccarat",
    image: "/game-previews/baccarat-preview.png",
    players: "60+ playing",
    path: "/baccarat",
    gradient: "from-red-500 to-purple-700",
  },
  {
    id: "plinko",
    name: "Plinko",
    image: "/game-previews/plinko-preview.png",
    players: "120+ playing",
    path: "/plinko",
    gradient: "from-purple-500 to-pink-700",
  },
  {
    id: "crash", // Added Crash to stake originals
    name: "Crash",
    image: "/game-previews/crash-preview.png", // Placeholder image
    players: "150+ playing",
    path: "/crash",
    gradient: "from-blue-500 to-cyan-700",
  },
];