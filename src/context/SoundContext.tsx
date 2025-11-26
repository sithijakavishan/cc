"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  ReactNode,
} from "react";
import { toast } from "sonner";

// Define paths to your sound files. You'll need to add these files to your public/sounds directory.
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

interface SoundContextType {
  play: (soundName: keyof typeof SOUND_PATHS) => void;
  volume: number;
  setVolume: (volume: number) => void;
  isMuted: boolean;
  toggleMute: () => void;
  isLoading: boolean;
}

const SoundContext = createContext<SoundContextType | undefined>(undefined);

export const SoundProvider = ({ children }: { children: ReactNode }) => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const soundBuffers = useRef<Map<keyof typeof SOUND_PATHS, AudioBuffer>>(new Map());

  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const initializeAudioContext = useCallback(() => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      gainNodeRef.current = audioContextRef.current.createGain();
      gainNodeRef.current.connect(audioContextRef.current.destination);
      gainNodeRef.current.gain.value = isMuted ? 0 : volume;
    }
    // Attempt to resume context if suspended (common in browsers)
    if (audioContextRef.current.state === "suspended") {
      audioContextRef.current.resume().catch((e) => console.error("Failed to resume AudioContext:", e));
    }
  }, [isMuted, volume]);

  useEffect(() => {
    // Initialize context on first render, but it might be suspended
    initializeAudioContext();

    const loadSounds = async () => {
      setIsLoading(true);
      const context = audioContextRef.current;
      if (!context) {
        console.error("AudioContext not initialized.");
        setIsLoading(false);
        return;
      }

      const promises = Object.entries(SOUND_PATHS).map(async ([name, path]) => {
        try {
          const response = await fetch(path);
          const arrayBuffer = await response.arrayBuffer();
          const audioBuffer = await context.decodeAudioData(arrayBuffer);
          soundBuffers.current.set(name as keyof typeof SOUND_PATHS, audioBuffer);
        } catch (error) {
          console.error(`Error loading sound ${name} from ${path}:`, error);
          toast.error(`Failed to load sound: ${name}`);
        }
      });

      await Promise.all(promises);
      setIsLoading(false);
    };

    loadSounds();

    // Add event listeners to resume audio context on user interaction
    const resumeAudio = () => {
      if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume().then(() => {
          console.log('AudioContext resumed by user interaction.');
        }).catch(e => console.error('Error resuming AudioContext:', e));
      }
    };

    document.addEventListener('click', resumeAudio);
    document.addEventListener('keydown', resumeAudio);

    return () => {
      document.removeEventListener('click', resumeAudio);
      document.removeEventListener('keydown', resumeAudio);
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(e => console.error("Error closing AudioContext:", e));
      }
    };
  }, [initializeAudioContext]);

  useEffect(() => {
    if (gainNodeRef.current) {
      gainNodeRef.current.gain.value = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const play = useCallback(
    (soundName: keyof typeof SOUND_PATHS) => {
      if (isLoading || isMuted || !audioContextRef.current || !gainNodeRef.current) {
        return;
      }

      const buffer = soundBuffers.current.get(soundName);
      if (buffer) {
        const source = audioContextRef.current.createBufferSource();
        source.buffer = buffer;
        source.connect(gainNodeRef.current);
        source.start(0);
      } else {
        console.warn(`Sound "${soundName}" not loaded.`);
      }
    },
    [isLoading, isMuted]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const handleSetVolume = useCallback((newVolume: number) => {
    setVolume(Math.max(0, Math.min(1, newVolume))); // Ensure volume is between 0 and 1
  }, []);

  return (
    <SoundContext.Provider
      value={{ play, volume, setVolume: handleSetVolume, isMuted, toggleMute, isLoading }}
    >
      {children}
    </SoundContext.Provider>
  );
};

export const useSound = () => {
  const context = useContext(SoundContext);
  if (context === undefined) {
    throw new Error("useSound must be used within a SoundProvider");
  }
  return context;
};