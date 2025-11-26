import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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
  const randomBytes = new Uint32Array(array.length);
  crypto.getRandomValues(randomBytes); // Use Deno's crypto for secure randomness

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
    value -= 10;
    aces--;
  }
  return value;
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response('Unauthorized: Missing Authorization header', { status: 401, headers: corsHeaders });
    }

    const token = authHeader.replace('Bearer ', '');
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: `Bearer ${token}` } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return new Response('Unauthorized: Invalid or expired token', { status: 401, headers: corsHeaders });
    }
    const userId = user.id;

    // Fetch global game settings from Supabase database
    const { data: settings, error: settingsError } = await supabase
      .from('game_settings')
      .select('global_house_edge')
      .single();

    if (settingsError) {
      console.error('Error fetching game settings:', settingsError);
      return new Response(JSON.stringify({ error: 'Failed to fetch game settings' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const globalHouseEdge = settings?.global_house_edge ?? 2; // Default to 2% if not found
    const houseEdgeFactor = 1 - (globalHouseEdge / 100);

    const { action, betAmount, playerHand: clientPlayerHand, dealerHand: clientDealerHand, currentDeck: clientDeck } = await req.json();

    let deck = clientDeck || createDeck();
    let playerHand = clientPlayerHand || [];
    let dealerHand = clientDealerHand || [];
    let gameState = "playing";
    let message = "";
    let balanceChange = 0;
    let outcome: "win" | "lose" | "push" = "lose";
    let payout = 0;

    switch (action) {
      case "deal": {
        if (betAmount <= 0) {
          return new Response(JSON.stringify({ error: "Bet amount must be positive." }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        
        // Deduct bet on client, server confirms logic
        // For now, we'll just return the balance change.
        // In a real app, you'd update the user's balance in the DB here.

        if (deck.length < 10) {
          deck = createDeck();
          message = "Shuffling the deck!";
        }

        playerHand = [];
        dealerHand = [];

        playerHand.push(deck.pop()!);
        dealerHand.push(deck.pop()!);
        playerHand.push(deck.pop()!);
        dealerHand.push(deck.pop()!);

        const playerValue = calculateHandValue(playerHand);
        const dealerFullValue = calculateHandValue(dealerHand);

        if (playerValue === 21) {
          if (dealerFullValue === 21) {
            outcome = "push";
            balanceChange = 0; // Bet returned
            message = "Both have Blackjack! It's a push.";
            payout = betAmount;
            gameState = "gameOver";
          } else {
            outcome = "win";
            balanceChange = (betAmount * 2.5 * houseEdgeFactor) - betAmount; // Blackjack pays 3:2
            message = "Blackjack! You win!";
            payout = betAmount * 2.5 * houseEdgeFactor;
            gameState = "gameOver";
          }
        } else {
          message = "Your turn!";
          gameState = "playerTurn";
        }
        break;
      }
      case "hit": {
        if (playerHand.length === 0) {
          return new Response(JSON.stringify({ error: "Game not started." }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        const newCard = deck.pop()!;
        playerHand.push(newCard);
        const playerValue = calculateHandValue(playerHand);

        if (playerValue > 21) {
          outcome = "lose";
          balanceChange = -betAmount;
          message = "Bust! You went over 21.";
          gameState = "gameOver";
        } else if (playerValue === 21) {
          message = "21! Dealer's turn.";
          gameState = "dealerTurn"; // Transition to dealer's turn
        } else {
          message = "You hit.";
          gameState = "playerTurn";
        }
        break;
      }
      case "stand": {
        if (playerHand.length === 0) {
          return new Response(JSON.stringify({ error: "Game not started." }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        message = "You stand. Dealer's turn.";
        gameState = "dealerTurn";
        break;
      }
      case "dealerTurn": {
        if (playerHand.length === 0) {
          return new Response(JSON.stringify({ error: "Game not started." }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        let currentDealerHand = [...dealerHand];
        let dealerValue = calculateHandValue(currentDealerHand);
        const playerValue = calculateHandValue(playerHand);

        while (dealerValue < 17) {
          const newCard = deck.pop()!;
          currentDealerHand.push(newCard);
          dealerValue = calculateHandValue(currentDealerHand);
        }
        dealerHand = currentDealerHand;

        if (playerValue > 21) { // Should have been caught earlier, but as a safeguard
          outcome = "lose";
          balanceChange = -betAmount;
          message = "You busted!";
        } else if (dealerValue > 21) {
          outcome = "win";
          balanceChange = (betAmount * 2 * houseEdgeFactor) - betAmount;
          message = "Dealer busted! You win!";
          payout = betAmount * 2 * houseEdgeFactor;
        } else if (playerValue > dealerValue) {
          outcome = "win";
          balanceChange = (betAmount * 2 * houseEdgeFactor) - betAmount;
          message = "You win!";
          payout = betAmount * 2 * houseEdgeFactor;
        } else if (dealerValue > playerValue) {
          outcome = "lose";
          balanceChange = -betAmount;
          message = "Dealer wins!";
        } else {
          outcome = "push";
          balanceChange = 0; // Bet returned
          message = "It's a push!";
          payout = betAmount;
        }
        gameState = "gameOver";
        break;
      }
      default:
        return new Response(JSON.stringify({ error: "Invalid action." }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({
      playerHand,
      dealerHand,
      deck,
      gameState,
      message,
      balanceChange,
      outcome,
      payout,
      globalHouseEdge,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Blackjack Edge Function Error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});