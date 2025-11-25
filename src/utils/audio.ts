"use client";

// Define paths to your sound files. You'll need to add these files to your public/sounds directory.
// For example, create public/sounds/deal.mp3, public/sounds/hit.mp3, etc.
const SOUND_PATHS = {
  deal: "/sounds/deal.mp3",
  hit: "/sounds/hit.mp3",
  stand: "/sounds/stand.mp3",
  win: "/sounds/win.mp3",
  lose: "/sounds/lose.mp3",
  chip: "/sounds/chip.mp3", // For betting
  shuffle: "/sounds/shuffle.mp3",
  gemReveal: "/sounds/gem_reveal.mp3", // New for Mines
  mineExplode: "/sounds/mine_explode.mp3", // New for Mines
  cashOut: "/sounds/cash_out.mp3", // New for Mines
  chipDrop: "/sounds/chip_drop.mp3", // New for Plinko
  slotLand: "/sounds/slot_land.mp3", // New for Plinko
  click: "/sounds/click.mp3", // New for general clicks
};

const playSound = (soundName: keyof typeof SOUND_PATHS) => {
  const path = SOUND_PATHS[soundName];
  if (path) {
    const audio = new Audio(path);
    audio.volume = 0.5; // Adjust volume as needed
    audio.play().catch(e => console.warn(`Failed to play sound ${soundName}:`, e));
  }
};

export { playSound };