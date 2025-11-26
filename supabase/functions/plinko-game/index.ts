import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Pre-calculate factorials for Binomial coefficient (nCk)
const factorialCache: number[] = [1];
const getFactorial = (n: number): number => {
    if (factorialCache[n]) return factorialCache[n];
    for (let i = factorialCache.length; i <= n; i++) {
        factorialCache[i] = factorialCache[i - 1] * i;
    }
    return factorialCache[n];
};

const nCk = (n: number, k: number): number => {
    if (k < 0 || k > n) return 0;
    if (k === 0 || k === n) return 1;
    if (k > n / 2) k = n - k;
    return getFactorial(n) / (getFactorial(k) * getFactorial(n - k));
};

type RiskLevel = "low" | "medium" | "high";

const getMultipliers = (rows: number, risk: RiskLevel): number[] => {
    const numSlots = rows + 1;
    const probabilities: number[] = [];
    
    const halfPowerRows = Math.pow(0.5, rows);

    for (let k = 0; k < numSlots; k++) {
        const combinations = nCk(rows, k);
        const probability = combinations * halfPowerRows;
        probabilities.push(probability);
    }
    
    let riskFactorMultiplier = 1; 
    if (risk === "low") riskFactorMultiplier = 0.5; 
    else if (risk === "medium") riskFactorMultiplier = 1;
    else if (risk === "high") riskFactorMultiplier = 2; 

    const targetExpectedValue = 0.98; 

    let currentEV = 0;
    const initialMultipliers = probabilities.map((prob, index) => {
        const invProb = 1 / prob;
        let mult = invProb * riskFactorMultiplier;
        
        const numSlots = rows + 1;
        const isCenter = index >= Math.floor(numSlots / 2) - 1 && index <= Math.ceil(numSlots / 2);
        
        if (risk === "low") {
            mult = Math.min(mult, 5.0); 
            if (isCenter && mult < 0.5) mult = 0.5;
        } else if (risk === "medium") {
            mult = Math.min(mult, 100);
        }

        mult = Math.max(0.0, mult);
        currentEV += mult * prob;
        return mult;
    });

    const requiredScaling = targetExpectedValue / currentEV;

    const finalMultipliers = initialMultipliers.map(mult => {
        let finalMult = mult * requiredScaling;
        
        if (finalMult < 0.1) finalMult = 0; 
        else if (finalMult < 0.5) finalMult = 0.5;

        return parseFloat(finalMult.toFixed(2));
    });

    return finalMultipliers;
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

    const { action, betAmount, risk, rows, chipsToDrop } = await req.json();

    let message = "";
    let balanceChange = 0;
    let finalMultiplier = 0;
    let finalSlotIndex = 0;
    let totalWinnings = 0;
    let totalBetMade = betAmount * chipsToDrop;

    switch (action) {
      case "drop": {
        if (totalBetMade <= 0 || isNaN(totalBetMade)) {
          return new Response(JSON.stringify({ error: "Total bet amount must be positive." }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        if (rows < 8 || rows > 12) {
          return new Response(JSON.stringify({ error: "Rows must be between 8 and 12." }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        const currentMultipliers = getMultipliers(rows, risk);
        const dropResults: { multiplier: number; index: number; bet: number }[] = [];

        const randomBytes = new Uint32Array(rows * chipsToDrop);
        crypto.getRandomValues(randomBytes); // Secure randomness for bounces

        for (let c = 0; c < chipsToDrop; c++) {
            let currentRightBounces = 0;
            for (let i = 0; i < rows; i++) {
                const randomValue = randomBytes[c * rows + i];
                const moveRight = randomValue % 2 === 0; // 50/50 chance
                if (moveRight) {
                    currentRightBounces++;
                }
            }
            const landedMultiplier = currentMultipliers[currentRightBounces];
            dropResults.push({ multiplier: landedMultiplier, index: currentRightBounces, bet: betAmount });
        }

        totalWinnings = dropResults.reduce((sum, res) => {
            return sum + (res.bet * res.multiplier * houseEdgeFactor); // Apply house edge here
        }, 0);

        balanceChange = totalWinnings - totalBetMade;
        
        // For display, pick the result with the highest multiplier from the run
        const displayResult = dropResults.reduce((max, current) => current.multiplier > max.multiplier ? current : max, dropResults[0]);
        finalMultiplier = displayResult.multiplier;
        finalSlotIndex = displayResult.index;

        message = `Dropped ${chipsToDrop} chips. Net Winnings: ${balanceChange >= 0 ? '+' : ''}${balanceChange.toLocaleString()} $FUN.`;
        break;
      }
      default:
        return new Response(JSON.stringify({ error: "Invalid action." }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({
      finalMultiplier,
      finalSlotIndex,
      balanceChange,
      totalWinnings,
      totalBetMade,
      message,
      globalHouseEdge,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Plinko Edge Function Error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});