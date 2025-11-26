import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Cell {
  id: number;
  hasMine: boolean;
  isRevealed: boolean;
  isClicked: boolean;
}

const GRID_SIZE = 25; // 5x5 grid

const generateGrid = (minesCount: number): Cell[] => {
  const newGrid: Cell[] = Array.from({ length: GRID_SIZE }, (_, i) => ({
    id: i,
    hasMine: false,
    isRevealed: false,
    isClicked: false,
  }));

  let minesPlaced = 0;
  const randomBytes = new Uint32Array(GRID_SIZE);
  crypto.getRandomValues(randomBytes); // Secure randomness for mine placement

  while (minesPlaced < minesCount) {
    const randomIndex = randomBytes[minesPlaced] % GRID_SIZE; // Use randomBytes for index
    if (!newGrid[randomIndex].hasMine) {
      newGrid[randomIndex].hasMine = true;
      minesPlaced++;
    }
  }
  return newGrid;
};

const calculatePotentialMultiplier = (safeClicks: number, totalTiles: number, totalMines: number): number => {
  if (safeClicks === 0) return 1;
  let multiplier = 1;
  for (let i = 0; i < safeClicks; i++) {
    multiplier *= (totalTiles - i) / (totalTiles - totalMines - i);
  }
  return multiplier;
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

    const { action, betAmount, minesCount, clickedCellId, currentGrid, cellsClickedCount: clientCellsClickedCount } = await req.json();

    let grid: Cell[] = currentGrid || [];
    let gameState = "betting";
    let message = "";
    let balanceChange = 0;
    let outcome: "cashed_out" | "hit_mine" | "playing" = "playing";
    let winnings = 0;
    let currentMultiplier = 1;
    let cellsClickedCount = clientCellsClickedCount || 0;

    switch (action) {
      case "start": {
        if (betAmount <= 0 || isNaN(betAmount)) {
          return new Response(JSON.stringify({ error: "Bet amount must be positive." }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        if (minesCount < 1 || minesCount >= GRID_SIZE) {
          return new Response(JSON.stringify({ error: `Number of mines must be between 1 and ${GRID_SIZE - 1}.` }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        grid = generateGrid(minesCount);
        gameState = "playing";
        message = `Game started! Bet: ${betAmount}, Mines: ${minesCount}`;
        cellsClickedCount = 0;
        currentMultiplier = 1;
        break;
      }
      case "click": {
        if (gameState !== "playing" || clickedCellId === undefined || !grid[clickedCellId]) {
          return new Response(JSON.stringify({ error: "Invalid game state or cell click." }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        if (grid[clickedCellId].isClicked) {
          return new Response(JSON.stringify({ error: "Cell already clicked." }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        grid = grid.map((cell) =>
          cell.id === clickedCellId ? { ...cell, isClicked: true, isRevealed: true } : cell
        );

        const clickedCell = grid[clickedCellId];

        if (clickedCell.hasMine) {
          gameState = "gameOver";
          outcome = "hit_mine";
          balanceChange = -betAmount;
          message = `BOOM! You hit a mine and lost ${betAmount.toLocaleString()} $FUN.`;
          grid = grid.map(cell => ({ ...cell, isRevealed: true })); // Reveal all mines
        } else {
          cellsClickedCount++;
          currentMultiplier = calculatePotentialMultiplier(cellsClickedCount, GRID_SIZE, minesCount);
          message = `Safe! Potential winnings: ${(betAmount * currentMultiplier * houseEdgeFactor).toLocaleString()} $FUN`;

          const revealedSafeCells = grid.filter(cell => cell.isClicked && !cell.hasMine).length;
          if (revealedSafeCells === (GRID_SIZE - minesCount)) {
            gameState = "gameOver";
            outcome = "cashed_out";
            winnings = betAmount * currentMultiplier * houseEdgeFactor;
            balanceChange = winnings - betAmount;
            message = `All safe cells revealed! Auto-cashed out ${winnings.toLocaleString()} $FUN.`;
            grid = grid.map(cell => ({ ...cell, isRevealed: true })); // Reveal all mines
          }
        }
        break;
      }
      case "cashout": {
        if (gameState !== "playing" || cellsClickedCount === 0) {
          return new Response(JSON.stringify({ error: "You need to click at least one safe cell to cash out." }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        gameState = "gameOver";
        outcome = "cashed_out";
        currentMultiplier = calculatePotentialMultiplier(cellsClickedCount, GRID_SIZE, minesCount);
        winnings = betAmount * currentMultiplier * houseEdgeFactor;
        balanceChange = winnings - betAmount;
        message = `Cashed out! You won ${winnings.toLocaleString()} $FUN.`;
        grid = grid.map(cell => ({ ...cell, isRevealed: true })); // Reveal all mines
        break;
      }
      default:
        return new Response(JSON.stringify({ error: "Invalid action." }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({
      grid,
      gameState,
      message,
      balanceChange,
      outcome,
      winnings,
      currentMultiplier,
      cellsClickedCount,
      globalHouseEdge,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Mines Edge Function Error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});