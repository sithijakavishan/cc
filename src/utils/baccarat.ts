"use client";

// Interfaces
export interface GameCard {
  suit: string;
  rank: string;
  value: number;
}

// Constants
const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const suits = ["♠", "♥", "♦", "♣"];

/**
 * Creates a standard 52-card deck for Baccarat.
 * Card values: A=1, 10/J/Q/K=0, others are face value.
 */
export const createDeck = (): GameCard[] => {
  const deck: GameCard[] = [];
  for (const suit of suits) {
    for (const rank of ranks) {
      let value: number;
      if (["10", "J", "Q", "K"].includes(rank)) {
        value = 0;
      } else if (rank === "A") {
        value = 1;
      } else {
        value = parseInt(rank);
      }
      deck.push({ suit, rank, value });
    }
  }
  return shuffleDeck(deck);
};

/**
 * Shuffles a deck of cards using the Fisher-Yates algorithm.
 */
export const shuffleDeck = (deck: GameCard[]): GameCard[] => {
  const array = [...deck]; // Create a copy to avoid mutating the original deck reference directly
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
};

/**
 * Calculates the Baccarat hand value (sum modulo 10).
 */
export const calculateBaccaratHandValue = (hand: GameCard[]): number => {
  const sum = hand.reduce((total, card) => total + card.value, 0);
  return sum % 10;
};