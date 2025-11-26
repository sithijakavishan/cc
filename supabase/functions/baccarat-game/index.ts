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

const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const suits = ["♠", "♥", "♦", "♣"];

const createDeck = (): GameCard[] => {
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

const shuffleDeck = (deck: GameCard[]): GameCard[] => {
  const array = [...deck];
  const randomBytes = new Uint32Array(array.length);
  crypto.getRandomValues(randomBytes);

  for (let i = array.length - 1; i > 0; i--) {
    const j = randomBytes[i] % (i + 1);
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
};

const calculateBaccaratHandValue = (hand: GameCard[]): number => {
  const sum = hand.reduce((total, card) => total + card.value, 0);
  return sum % 10;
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

    const globalHouseEdge = settings?.global_house_edge ?? 2;
    const houseEdgeFactor = 1 - (globalHouseEdge / 100);

    const { action, betAmount, betOn, playerHand: clientPlayerHand, bankerHand: clientBankerHand, currentDeck: clientDeck } = await req.json();

    let deck = clientDeck || createDeck();
    let playerHand = clientPlayerHand || [];
    let bankerHand = clientBankerHand || [];
    let gameState = "playing";
    let message = "";
    let balanceChange = 0;
    let outcome: "win" | "lose" | "push" = "lose";
    let payout = 0;

    switch (action) {
      case "deal": {
        if (betAmount <= 0 || isNaN(betAmount)) {
          return new Response(JSON.stringify({ error: "Bet amount must be positive." }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        if (deck.length < 10) {
          deck = createDeck();
          message = "Shuffling the deck!";
        }

        playerHand = [];
        bankerHand = [];

        playerHand.push(deck.pop()!);
        bankerHand.push(deck.pop()!);
        playerHand.push(deck.pop()!);
        bankerHand.push(deck.pop()!);

        let finalPlayerHand = [...playerHand];
        let finalBankerHand = [...bankerHand];

        const playerInitialValue = calculateBaccaratHandValue(finalPlayerHand);
        const bankerInitialValue = calculateBaccaratHandValue(finalBankerHand);

        // Check for naturals
        if (playerInitialValue >= 8 || bankerInitialValue >= 8) {
            message = "Checking for Naturals...";
        } else {
            // Player's third card rule
            let playerDrewThird = false;
            if (playerInitialValue <= 5) {
                finalPlayerHand.push(deck.pop()!);
                playerDrewThird = true;
            }
            
            // Banker's third card rule
            const playerThirdCardValue = playerDrewThird ? finalPlayerHand[2].value : -1;
            const bankerCurrentValue = calculateBaccaratHandValue(finalBankerHand);

            if (
                (bankerCurrentValue <= 2) ||
                (bankerCurrentValue === 3 && playerThirdCardValue !== 8) ||
                (bankerCurrentValue === 4 && [2, 3, 4, 5, 6, 7].includes(playerThirdCardValue)) ||
                (bankerCurrentValue === 5 && [4, 5, 6, 7].includes(playerThirdCardValue)) ||
                (bankerCurrentValue === 6 && [6, 7].includes(playerThirdCardValue))
            ) {
                finalBankerHand.push(deck.pop()!);
            }
        }

        playerHand = finalPlayerHand;
        bankerHand = finalBankerHand;

        const playerFinalValue = calculateBaccaratHandValue(playerHand);
        const bankerFinalValue = calculateBaccaratHandValue(bankerHand);

        let netPayout = 0;

        if (playerFinalValue === bankerFinalValue) {
          message = "It's a Tie!";
          if (betOn === "tie") {
            outcome = "win";
            payout = betAmount * 9 * houseEdgeFactor; // Tie bet typically pays 8:1 or 9:1
            netPayout = payout - betAmount;
          } else {
            outcome = "push"; // Main bet is returned
            payout = betAmount;
            netPayout = 0;
          }
        } else if (playerFinalValue > bankerFinalValue) {
          message = "Player Wins!";
          if (betOn === "player") {
            outcome = "win";
            payout = betAmount * 2 * houseEdgeFactor; // Player bet pays 1:1
            netPayout = payout - betAmount;
          } else {
            netPayout = -betAmount;
          }
        } else { // bankerFinalValue > playerFinalValue
          message = "Banker Wins!";
          if (betOn === "banker") {
            outcome = "win";
            payout = betAmount * 1.95 * houseEdgeFactor; // Banker bet pays 1:1 minus 5% commission (simulated)
            netPayout = payout - betAmount;
          } else {
            netPayout = -betAmount;
          }
        }
        balanceChange = netPayout;
        gameState = "gameOver";
        break;
      }
      default:
        return new Response(JSON.stringify({ error: "Invalid action." }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({
      playerHand,
      bankerHand,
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
    console.error('Baccarat Edge Function Error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});