"use client";

import React, { useState, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

interface SmokePuff {
  id: number;
  x: number; // Percentage from left (e.g., 50)
  y: number; // Percentage from top (e.g., 33.33)
  offsetY: number; // Pixel offset from base Y (e.g., -10 for moving up)
  createdAt: number; // Timestamp for animation timing
}

interface SmokeTrailProps {
  rocketX: string; // e.g., "50" (percentage as string)
  rocketY: string; // e.g., "33.33" (base percentage as string)
  rocketOffsetY: number; // e.g., -10 (pixel offset from base Y)
  isGameRunning: boolean;
}

const SMOKE_LIFESPAN = 1000; // milliseconds
const SMOKE_INTERVAL = 100; // milliseconds between new puffs

const SmokeTrail = ({ rocketX, rocketY, rocketOffsetY, isGameRunning }: SmokeTrailProps) => {
  const [smokePuffs, setSmokePuffs] = useState<SmokePuff[]>([]);
  const puffIdCounter = useRef(0);
  const lastPuffTime = useRef(0);

  useEffect(() => {
    if (!isGameRunning) {
      setSmokePuffs([]); // Clear smoke when game is not running
      return;
    }

    const generatePuff = () => {
      const now = performance.now();
      if (now - lastPuffTime.current > SMOKE_INTERVAL) {
        puffIdCounter.current += 1;
        setSmokePuffs((prev) => [
          ...prev,
          {
            id: puffIdCounter.current,
            x: parseFloat(rocketX),
            y: parseFloat(rocketY),
            offsetY: rocketOffsetY,
            createdAt: now,
          },
        ]);
        lastPuffTime.current = now;
      }
    };

    const animationFrame = requestAnimationFrame(function animate() {
      generatePuff();
      // Clean up old puffs
      setSmokePuffs((prev) => prev.filter((puff) => now - puff.createdAt < SMOKE_LIFESPAN));
      requestAnimationFrame(animate);
    });

    return () => cancelAnimationFrame(animationFrame);
  }, [isGameRunning, rocketX, rocketY, rocketOffsetY]);

  return (
    <>
      {smokePuffs.map((puff) => (
        <div
          key={puff.id}
          className="absolute w-6 h-6 bg-gray-400 rounded-full opacity-0 animate-smoke-puff z-0"
          style={{
            left: `calc(${puff.x}% - 12px)`, // Center the puff horizontally
            top: `calc(${puff.y}% + ${puff.offsetY}px + 20px - 12px)`, // Position slightly below the rocket, centered vertically
            animationDelay: `${(performance.now() - puff.createdAt) * -1}ms`, // Start animation from current state
          }}
        />
      ))}
    </>
  );
};

export default SmokeTrail;