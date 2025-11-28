import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { webcrypto } from 'crypto'; // Use webcrypto for cryptographically secure randomness

console.log('Blackjack server: Starting up...'); // Added log

const app = express();
const httpServer = createServer(app);
const PORT = 3001; // Server will run on port 3001

app.use(cors({
  origin: 'http://localhost:8080', // Allow requests from your React app
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type'],
}));
app.use(express.json()); // For parsing application/json

// --- Blackjack Game Logic (Server-Side) ---

interface GameCard {
  suit: string;
  rank: string;
  value: number;
}

const ranks = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
const suits = ["♠", "♥", "♦", "♣"];

const createDeck = (): GameCard[] => {
  const deck: GameCard[] = [];
  for (const suit of suits) {
    for (const rank of ranks) {
      let value: number;
      if (["J", "Q", "K"].includes(rank)) {
        value = 10;
      } else if (rank === "A") {
        value = 11; // Ace initially 11, can be 1 if hand busts
      } else {
        value = parseInt(rank);
      }
      deck.push({ suit, rank, value });
    }
  }
  return shuffleDeck(deck);
};

const shuffleDeck = (deck: GameCard[]): GameCard[] => {
  const array = [...deck];
  const randomBytes = new Uint32Array(array.length);
  webcrypto.getRandomValues(randomBytes); // Cryptographically strong random numbers

  for (let i = array.length - 1; i > 0; i--) {
    const j = randomBytes[i] % (i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
};

const calculateHandValue = (hand: GameCard[]): number => {
  let value = hand.reduce((sum, card) => sum + card.value, 0);
  let aces = hand.filter(card => card.rank === "A").length;

  while (value > 21 && aces > 0) {
    value -= 10; // Change Ace from 11 to 1
    aces--;
  }
  return value;
};

// In-memory game states (for demonstration, in production this would be a database)
interface BlackjackGameState {
  deck: GameCard[];
  playerHand: GameCard[];
  dealerHand: GameCard[];
  betAmount: number;
  gameState: "betting" | "dealing" | "playerTurn" | "dealerTurn" | "gameOver";
  message: string;
  userId: string;
}

const activeGames = new Map<string, BlackjackGameState>(); // userId -> game state

// API Endpoints
app.post('/api/blackjack/deal', (req, res) => {
  const { userId, betAmount } = req.body;

  if (!userId || !betAmount || betAmount <= 0) {
    return res.status(400).json({ error: 'Invalid request: userId and positive betAmount are required.' });
  }

  let deck = createDeck();
  const playerHand: GameCard[] = [];
  const dealerHand: GameCard[] = [];

  // Deal initial cards
  playerHand.push(deck.pop()!);
  dealerHand.push(deck.pop()!);
  playerHand.push(deck.pop()!);
  dealerHand.push(deck.pop()!);

  const playerValue = calculateHandValue(playerHand);
  const dealerFullValue = calculateHandValue(dealerHand);

  let gameState: BlackjackGameState['gameState'];
  let message: string;
  let outcome: "win" | "lose" | "push" | "none" = "none";
  let payout = 0;

  if (playerValue === 21) {
    if (dealerFullValue === 21) {
      gameState = "gameOver";
      message = "Both have Blackjack! It's a push.";
      outcome = "push";
      payout = betAmount; // Return bet
    } else {
      gameState = "gameOver";
      message = "Blackjack! You win!";
      outcome = "win";
      payout = betAmount * 2.5; // 1.5x profit + original bet
    }
  } else {
    gameState = "playerTurn";
    message = "Your turn!";
  }

  const newGameState: BlackjackGameState = {
    deck,
    playerHand,
    dealerHand,
    betAmount,
    gameState,
    message,
    userId,
  };
  activeGames.set(userId, newGameState);

  res.json({
    playerHand,
    dealerHand,
    gameState,
    message,
    outcome,
    payout,
    playerValue: calculateHandValue(playerHand),
    dealerVisibleValue: calculateHandValue([dealerHand[0]]),
    dealerFullValue: calculateHandValue(dealerHand),
  });
});

app.post('/api/blackjack/hit', (req, res) => {
  const { userId } = req.body;
  const gameState = activeGames.get(userId);

  if (!gameState || gameState.gameState !== "playerTurn") {
    return res.status(400).json({ error: 'Invalid game state or no active game.' });
  }

  let { deck, playerHand, dealerHand, betAmount } = gameState;

  const newCard = deck.pop()!;
  playerHand.push(newCard);

  const playerValue = calculateHandValue(playerHand);

  let message = "You hit!";
  let currentGameState: BlackjackGameState['gameState'] = "playerTurn";
  let outcome: "win" | "lose" | "push" | "none" = "none";
  let payout = 0;

  if (playerValue > 21) {
    currentGameState = "gameOver";
    message = "Bust! You went over 21.";
    outcome = "lose";
    payout = 0;
    activeGames.delete(userId); // Game over, remove from active games
  } else if (playerValue === 21) {
    currentGameState = "dealerTurn"; // Automatically proceed to dealer's turn
    message = "21! Dealer's turn.";
  }

  gameState.deck = deck;
  gameState.playerHand = playerHand;
  gameState.gameState = currentGameState;
  gameState.message = message;
  activeGames.set(userId, gameState); // Update game state

  res.json({
    playerHand,
    dealerHand,
    gameState: currentGameState,
    message,
    outcome,
    payout,
    playerValue,
    dealerVisibleValue: calculateHandValue([dealerHand[0]]),
    dealerFullValue: calculateHandValue(dealerHand),
  });
});

app.post('/api/blackjack/stand', (req, res) => {
  const { userId } = req.body;
  const gameState = activeGames.get(userId);

  if (!gameState || gameState.gameState !== "playerTurn") {
    return res.status(400).json({ error: 'Invalid game state or no active game.' });
  }

  gameState.gameState = "dealerTurn";
  gameState.message = "You stand. Dealer's turn.";
  activeGames.set(userId, gameState); // Update game state

  res.json({
    playerHand: gameState.playerHand,
    dealerHand: gameState.dealerHand,
    gameState: gameState.gameState,
    message: gameState.message,
    outcome: "none",
    payout: 0,
    playerValue: calculateHandValue(gameState.playerHand),
    dealerVisibleValue: calculateHandValue([gameState.dealerHand[0]]),
    dealerFullValue: calculateHandValue(gameState.dealerHand),
  });
});

app.post('/api/blackjack/dealerTurn', (req, res) => {
  const { userId } = req.body;
  const gameState = activeGames.get(userId);

  if (!gameState || gameState.gameState !== "dealerTurn") {
    return res.status(400).json({ error: 'Invalid game state or no active game.' });
  }

  let { deck, playerHand, dealerHand, betAmount } = gameState;

  // Dealer plays
  while (calculateHandValue(dealerHand) < 17) {
    dealerHand.push(deck.pop()!);
  }

  const playerValue = calculateHandValue(playerHand);
  const dealerValue = calculateHandValue(dealerHand);

  let outcome: "win" | "lose" | "push";
  let message: string;
  let payout = 0;

  if (playerValue > 21) { // Should have been caught earlier, but as a safeguard
    outcome = "lose";
    message = "You busted!";
    payout = 0;
  } else if (dealerValue > 21) {
    outcome = "win";
    message = "Dealer busted! You win!";
    payout = betAmount * 2; // 1x profit + original bet
  } else if (playerValue > dealerValue) {
    outcome = "win";
    message = "You win!";
    payout = betAmount * 2; // 1x profit + original bet
  } else if (dealerValue > playerValue) {
    outcome = "lose";
    message = "Dealer wins!";
    payout = 0;
  } else {
    outcome = "push";
    message = "It's a push!";
    payout = betAmount; // Return bet
  }

  gameState.deck = deck;
  gameState.dealerHand = dealerHand;
  gameState.gameState = "gameOver";
  gameState.message = message;
  activeGames.delete(userId); // Game over, remove from active games

  res.json({
    playerHand,
    dealerHand,
    gameState: "gameOver",
    message,
    outcome,
    payout,
    playerValue,
    dealerVisibleValue: calculateHandValue([dealerHand[0]]),
    dealerFullValue: calculateHandValue(dealerHand),
  });
});

app.post('/api/blackjack/reset', (req, res) => {
  const { userId } = req.body;
  activeGames.delete(userId); // Clear game state for the user
  res.json({ message: 'Game state reset.' });
});

// Start the server
httpServer.listen(PORT, () => {
  console.log(`Blackjack server running on http://localhost:${PORT}`);
}).on('error', (err) => { // Added error handling for listen
  console.error('Blackjack server failed to start:', err.message);
});