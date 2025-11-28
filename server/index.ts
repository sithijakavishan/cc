import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { randomBytes } from 'crypto'; // Changed from webcrypto to randomBytes

console.log('Blackjack server: Starting up...');

const app = express();
const httpServer = createServer(app);
const PORT = 3001;

app.use(cors({
  origin: 'http://localhost:8080',
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type'],
}));
app.use(express.json());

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
        value = 11;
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
  const randomBuffer = randomBytes(array.length * 4); // Generate enough random bytes
  const randomNumbers = new Uint32Array(randomBuffer.buffer);

  for (let i = array.length - 1; i > 0; i--) {
    const j = randomNumbers[i] % (i + 1); // Use random number for index
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
};

const calculateHandValue = (hand: GameCard[]): number => {
  let value = hand.reduce((sum, card) => sum + card.value, 0);
  let aces = hand.filter(card => card.rank === "A").length;

  while (value > 21 && aces > 0) {
    value -= 10;
    aces--;
  }
  return value;
};

interface BlackjackGameState {
  deck: GameCard[];
  playerHand: GameCard[];
  dealerHand: GameCard[];
  betAmount: number;
  gameState: "betting" | "dealing" | "playerTurn" | "dealerTurn" | "gameOver";
  message: string;
  userId: string;
}

const activeGames = new Map<string, BlackjackGameState>();

// API Endpoints
app.post('/api/blackjack/deal', (req, res) => {
  console.log('Server: /api/blackjack/deal endpoint hit.');
  const { userId, betAmount } = req.body;
  console.log('Server: Received request body:', { userId, betAmount });

  if (!userId || !betAmount || betAmount <= 0) {
    console.error('Server: Invalid request - userId or betAmount missing/invalid.');
    return res.status(400).json({ error: 'Invalid request: userId and positive betAmount are required.' });
  }

  let deck = createDeck();
  const playerHand: GameCard[] = [];
  const dealerHand: GameCard[] = [];

  playerHand.push(deck.pop()!);
  dealerHand.push(deck.pop()!);
  playerHand.push(deck.pop()!);
  dealerHand.push(deck.pop()!);
  console.log('Server: Cards dealt - Player:', playerHand, 'Dealer:', dealerHand);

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
      payout = betAmount;
    } else {
      gameState = "gameOver";
      message = "Blackjack! You win!";
      outcome = "win";
      payout = betAmount * 2.5;
    }
  } else {
    gameState = "playerTurn";
    message = "Your turn!";
  }
  console.log('Server: Determined initial game state:', gameState, 'message:', message, 'outcome:', outcome);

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
  console.log('Server: Game state stored for userId:', userId);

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
  console.log('Server: Response sent for /api/blackjack/deal.');
});

app.post('/api/blackjack/hit', (req, res) => {
  console.log('Server: /api/blackjack/hit endpoint hit.');
  const { userId } = req.body;
  const gameState = activeGames.get(userId);
  console.log('Server: Received request for userId:', userId, 'Current game state:', gameState?.gameState);

  if (!gameState || gameState.gameState !== "playerTurn") {
    console.error('Server: Invalid game state or no active game for hit.');
    return res.status(400).json({ error: 'Invalid game state or no active game.' });
  }

  let { deck, playerHand, dealerHand, betAmount } = gameState;

  const newCard = deck.pop()!;
  playerHand.push(newCard);
  console.log('Server: Player hit, new card:', newCard, 'Player hand now:', playerHand);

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
    activeGames.delete(userId);
    console.log('Server: Player busted. Game over.');
  } else if (playerValue === 21) {
    currentGameState = "dealerTurn";
    message = "21! Dealer's turn.";
    console.log('Server: Player got 21. Dealer turn.');
  }

  gameState.deck = deck;
  gameState.playerHand = playerHand;
  gameState.gameState = currentGameState;
  gameState.message = message;
  activeGames.set(userId, gameState);
  console.log('Server: Game state updated for hit.');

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
  console.log('Server: Response sent for /api/blackjack/hit.');
});

app.post('/api/blackjack/stand', (req, res) => {
  console.log('Server: /api/blackjack/stand endpoint hit.');
  const { userId } = req.body;
  const gameState = activeGames.get(userId);
  console.log('Server: Received request for userId:', userId, 'Current game state:', gameState?.gameState);

  if (!gameState || gameState.gameState !== "playerTurn") {
    console.error('Server: Invalid game state or no active game for stand.');
    return res.status(400).json({ error: 'Invalid game state or no active game.' });
  }

  gameState.gameState = "dealerTurn";
  gameState.message = "You stand. Dealer's turn.";
  activeGames.set(userId, gameState);
  console.log('Server: Player stood. Game state updated to dealerTurn.');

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
  console.log('Server: Response sent for /api/blackjack/stand.');
});

app.post('/api/blackjack/dealerTurn', (req, res) => {
  console.log('Server: /api/blackjack/dealerTurn endpoint hit.');
  const { userId } = req.body;
  const gameState = activeGames.get(userId);
  console.log('Server: Received request for userId:', userId, 'Current game state:', gameState?.gameState);

  if (!gameState || gameState.gameState !== "dealerTurn") {
    console.error('Server: Invalid game state or no active game for dealerTurn.');
    return res.status(400).json({ error: 'Invalid game state or no active game.' });
  }

  let { deck, playerHand, dealerHand, betAmount } = gameState;

  console.log('Server: Dealer hand before playing:', dealerHand, 'value:', calculateHandValue(dealerHand));
  while (calculateHandValue(dealerHand) < 17) {
    const newCard = deck.pop()!;
    dealerHand.push(newCard);
    console.log('Server: Dealer hit, new card:', newCard, 'Dealer hand now:', dealerHand, 'value:', calculateHandValue(dealerHand));
  }

  const playerValue = calculateHandValue(playerHand);
  const dealerValue = calculateHandValue(dealerHand);
  console.log('Server: Final player value:', playerValue, 'Final dealer value:', dealerValue);

  let outcome: "win" | "lose" | "push";
  let message: string;
  let payout = 0;

  if (playerValue > 21) {
    outcome = "lose";
    message = "You busted!";
    payout = 0;
  } else if (dealerValue > 21) {
    outcome = "win";
    message = "Dealer busted! You win!";
    payout = betAmount * 2;
  } else if (playerValue > dealerValue) {
    outcome = "win";
    message = "You win!";
    payout = betAmount * 2;
  } else if (dealerValue > playerValue) {
    outcome = "lose";
    message = "Dealer wins!";
    payout = 0;
  } else {
    outcome = "push";
    message = "It's a push!";
    payout = betAmount;
  }
  console.log('Server: Determined final outcome:', outcome, 'message:', message, 'payout:', payout);

  gameState.deck = deck;
  gameState.dealerHand = dealerHand;
  gameState.gameState = "gameOver";
  gameState.message = message;
  activeGames.delete(userId);
  console.log('Server: Game over. State removed for userId:', userId);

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
  console.log('Server: Response sent for /api/blackjack/dealerTurn.');
});

app.post('/api/blackjack/reset', (req, res) => {
  console.log('Server: /api/blackjack/reset endpoint hit.');
  const { userId } = req.body;
  activeGames.delete(userId);
  console.log('Server: Game state reset for userId:', userId);
  res.json({ message: 'Game state reset.' });
});

// Start the server
httpServer.listen(PORT, () => {
  console.log(`Blackjack server running on http://localhost:${PORT}`);
}).on('error', (err) => {
  console.error('Blackjack server failed to start:', err.message);
});