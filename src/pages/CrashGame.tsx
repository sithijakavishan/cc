"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { Rocket, DollarSign, History, XCircle, CheckCircle, Repeat2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay";

interface GameResult {
  betAmount: number;
  cashOutMultiplier: number | null;
  crashPoint: number;
  winnings: number; // Net profit/loss
  timestamp: string;
  outcome: "cashed_out" | "crashed";
}

const MAX_CRASH_MULTIPLIER = 1000; // Max possible multiplier for the game

const CrashGame = () => {
  const { user, updateBalance, globalSettings } = useAuth();
  const [betAmount, setBetAmount] = useState<number>(10);
  const [targetMultiplierInput, setTargetMultiplierInput] = useState<number>(2.0); // For auto-cashout target input
  
  const [gameState, setGameState] = useState<"betting" | "playing" | "crashed" | "gameOver">("betting");
  const [currentMultiplier, setCurrentMultiplier] = useState<number>(1.0);
  const [crashPoint, setCrashPoint] = useState<number>(0);
  const [isGameRunning, setIsGameRunning] = useState<boolean>(false); // Tracks if animation loop is active
  const [isCashingOut, setIsCashingOut] = useState<boolean>(false); // Prevents multiple cash-outs

  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [message, setMessage] = useState<string>("Enter your bet and target, then click Start Round.");

  // Animation related refs
  const animationFrameId = useRef<number | null>(null);
  const startTime = useRef<DOMHighResTimeStamp | null>(null);
  const lastTime = useRef<DOMHighResTimeStamp | null>(null);
  const graphPoints = useRef<Array<{ x: number; y: number }>>([]);
  const graphRef = useRef<SVGSVGElement>(null);

  // GameOutcomeDisplay states
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false);
  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0);
  const [lastGameMessage, setLastGameMessage] = useState<string>("");

  // --- Utility Functions ---

  /**
   * Generates a realistic but unpredictable crash point, incorporating house edge.
   * The majority of crashes happen early (e.g., < 2x).
   * @returns {number} The hidden crash point.
   */
  const generateCrashPoint = useCallback(() => {
    const houseEdgeDecimal = globalSettings.globalHouseEdge / 100;
    const r = Math.random();
    let rawCrash: number;

    // User's desired distribution logic
    if (r < 0.5) { // 50% chance of being < ~6x
        rawCrash = 1.0 + Math.pow(r * 2, 2) * 5;
    } else if (r < 0.85) { // 35% chance for ~10x-20x
        rawCrash = 10.0 + Math.pow(r - 0.5, 2) * 10;
    } else { // 15% chance for ~20x-100x
        rawCrash = 20.0 + Math.random() * 80;
    }

    // Apply house edge by reducing the crash point
    // This is a simplification; a truly provably fair system would adjust the random number 'u'
    // in C = (1-H)/(1-u) or adjust the payout. For now, this directly impacts the crash point.
    const adjustedCrash = rawCrash * (1 - houseEdgeDecimal);

    // Ensure minimum crash point is 1.01x
    const finalCrashPoint = parseFloat(Math.max(1.01, adjustedCrash).toFixed(2));

    console.log("--- Crash Point Calculation Debug ---");
    console.log("Random (r):", r);
    console.log("House Edge Decimal:", houseEdgeDecimal);
    console.log("Raw Crash (before house edge):", rawCrash);
    console.log("Adjusted Crash (after house edge, before min/max):", adjustedCrash);
    console.log("Final Crash Point:", finalCrashPoint);
    console.log("-----------------------------------");

    return finalCrashPoint;
  }, [globalSettings.globalHouseEdge]);

  const initializeGame = useCallback(() => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }
    animationFrameId.current = null;
    startTime.current = null;
    lastTime.current = null;
    graphPoints.current = [];
    setGameState("betting");
    setCurrentMultiplier(1.0);
    setCrashPoint(0);
    setIsGameRunning(false);
    setIsCashingOut(false);
    setShowOutcomeDisplay(false);
    setLastGameOutcome(null);
    setLastGamePayout(0);
    setLastGameBetAmount(0);
    setLastGameMessage("");
    setMessage("Enter your bet and target, then click Start Round.");
  }, []);

  useEffect(() => {
    initializeGame();
    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [initializeGame]);

  const crash = useCallback(() => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }
    setIsGameRunning(false);
    setGameState("crashed");
    
    const netChange = -betAmount;
    updateBalance(netChange);
    const newResult: GameResult = {
        betAmount: betAmount,
        cashOutMultiplier: null,
        crashPoint: crashPoint,
        winnings: netChange,
        timestamp: new Date().toLocaleTimeString(),
        outcome: "crashed",
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));

    setLastGameOutcome("lose");
    setLastGamePayout(netChange);
    setLastGameBetAmount(betAmount);
    setLastGameMessage(`Crashed at ${crashPoint.toFixed(2)}x! Lost ${betAmount.toLocaleString()} $FUN.`);
    setShowOutcomeDisplay(true);
    setMessage(`Crashed at ${crashPoint.toFixed(2)}x. You lost $${betAmount.toFixed(2)}.`);
    toast.error(`Crashed at ${crashPoint.toFixed(2)}x! Lost ${betAmount.toLocaleString()} $FUN.`);
  }, [betAmount, crashPoint, updateBalance, setGameResults]);

  const cashOut = useCallback(() => {
    if (!isGameRunning || isCashingOut) return;
    setIsCashingOut(true);

    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }
    setIsGameRunning(false);
    setGameState("gameOver");

    const payout = betAmount * currentMultiplier;
    const profit = payout - betAmount;
    updateBalance(profit);

    const newResult: GameResult = {
        betAmount: betAmount,
        cashOutMultiplier: currentMultiplier,
        crashPoint: crashPoint,
        winnings: profit,
        timestamp: new Date().toLocaleTimeString(),
        outcome: "cashed_out",
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));

    setLastGameOutcome("cashed_out");
    setLastGamePayout(profit);
    setLastGameBetAmount(betAmount);
    setLastGameMessage(`Cashed out successfully at ${currentMultiplier.toFixed(2)}x! Won ${payout.toLocaleString()} $FUN (Profit: ${profit.toLocaleString()} $FUN)`);
    setShowOutcomeDisplay(true);
    setMessage(`Cashed out successfully at ${currentMultiplier.toFixed(2)}x! Won $${payout.toFixed(2)} (Profit: $${profit.toFixed(2)})`);
    toast.success(`Cashed out at ${currentMultiplier.toFixed(2)}x! Gained ${profit.toLocaleString()} $FUN.`);
  }, [isGameRunning, isCashingOut, betAmount, currentMultiplier, crashPoint, updateBalance, setGameResults]);

  const animateMultiplier = useCallback((timestamp: DOMHighResTimeStamp) => {
    if (!isGameRunning) return;

    if (!startTime.current) {
      startTime.current = timestamp;
      lastTime.current = timestamp;
    }

    const deltaTime = (timestamp - lastTime.current) / 1000; // time in seconds
    lastTime.current = timestamp;

    // User's exponential growth simulation:
    const speed = 0.05; // Base speed
    const acceleration = 0.5; // Multiplier of current multiplier
    const multiplierIncrease = (speed + currentMultiplier * acceleration / 100) * deltaTime;
    
    const newMultiplier = currentMultiplier + multiplierIncrease;
    setCurrentMultiplier(newMultiplier);

    // Update graph points
    if (graphRef.current) {
      const svgWidth = graphRef.current.clientWidth;
      const svgHeight = graphRef.current.clientHeight;
      const elapsed = timestamp - startTime.current;

      // Adjust maxTime and maxMultiplierForGraph for the new growth curve
      const maxTimeForGraph = 15000; // e.g., 15 seconds for graph x-axis
      const maxMultiplierForGraph = 50; // e.g., graph y-axis up to 50x

      const x = (elapsed / maxTimeForGraph) * svgWidth;
      const y = svgHeight - (Math.min(newMultiplier, maxMultiplierForGraph) / maxMultiplierForGraph) * svgHeight;
      
      graphPoints.current.push({ x, y });
      if (graphPoints.current.length > 200) {
        graphPoints.current.shift();
      }
    }

    // Check for crash
    if (newMultiplier >= crashPoint) {
      crash();
      return;
    }

    // Check if player's target is reached (auto cash-out)
    if (targetMultiplierInput > 0 && newMultiplier >= targetMultiplierInput) {
      // Trigger cash out at the target multiplier, not above
      setCurrentMultiplier(targetMultiplierInput); // Set to exact target before cash out
      cashOut();
      return;
    }

    animationFrameId.current = requestAnimationFrame(animateMultiplier);
  }, [isGameRunning, currentMultiplier, crashPoint, targetMultiplierInput, crash, cashOut]);

  const startGame = useCallback(() => {
    if (isGameRunning) return;

    if (!user) {
      toast.error("You must be logged in to play.");
      return;
    }

    const bet = parseFloat(betAmount.toFixed(2));
    const target = parseFloat(targetMultiplierInput.toFixed(2));

    // 1. Input Validation
    if (isNaN(bet) || bet <= 0 || bet > user.balance) {
      toast.error(`Invalid bet: Must be between $1 and $${user.balance.toFixed(2)}.`);
      return;
    }
    if (isNaN(target) || target < 1.01) {
      toast.error('Invalid target: Must be 1.01 or higher.');
      return;
    }

    // 2. Setup Round
    updateBalance(-bet); // Deduct bet immediately
    setLastGameBetAmount(bet); // Store for outcome display
    setCurrentMultiplier(1.00);
    setCrashPoint(generateCrashPoint());
    setIsGameRunning(true);
    setIsCashingOut(false); // Reset cash out flag
    startTime.current = null; // Reset animation start time
    lastTime.current = null; // Reset last update time
    graphPoints.current = []; // Clear graph points
    setShowOutcomeDisplay(false); // Hide previous outcome display
    setLastGameOutcome(null); // Clear previous outcome
    setMessage('Multiplier increasing... Cash out before the crash!');
    toast.info(`Game started! Bet: ${bet.toLocaleString()} $FUN. Target: ${target.toFixed(2)}x. Good luck!`);
    
    // 3. Start Animation Loop
    animationFrameId.current = requestAnimationFrame(animateMultiplier);
  }, [isGameRunning, user, betAmount, targetMultiplierInput, updateBalance, setLastGameBetAmount, generateCrashPoint, animateMultiplier]);

  const handleBetAmountChange = (value: number) => {
    if (gameState === "betting") {
      setBetAmount(Math.max(1, parseFloat(value.toFixed(2))));
    }
  };

  const handleTargetMultiplierChange = (value: number) => {
    if (gameState === "betting") {
      setTargetMultiplierInput(Math.max(1.01, parseFloat(value.toFixed(2))));
    }
  };

  const handleBetAmountModifier = (modifier: "half" | "double" | "max") => {
    if (gameState !== "betting" || !user) return;
    setBetAmount(prev => {
      let newAmount = prev;
      if (modifier === "half") newAmount = Math.max(1, Math.floor(prev / 2));
      if (modifier === "double") newAmount = prev * 2;
      if (modifier === "max") newAmount = user.balance;
      return parseFloat(newAmount.toFixed(2));
    });
  };

  const getGraphPath = () => {
    if (graphPoints.current.length < 2) return "";
    return graphPoints.current.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x},${p.y}`).join(" ");
  };

  const rocketPosition = () => {
    if (!graphRef.current || graphPoints.current.length === 0) return { x: 0, y: 0 };
    const lastPoint = graphPoints.current[graphPoints.current.length - 1];
    return {
      x: lastPoint.x,
      y: lastPoint.y,
    };
  };

  const rocketTransform = rocketPosition();

  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center p-4 bg-gray-900 text-white">
      <Card className="w-full max-w-4xl bg-gray-800 border-gray-700 shadow-2xl">
        <CardHeader className="text-center bg-gray-700 rounded-t-lg p-4">
          <CardTitle className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-600">
            Crash
          </CardTitle>
          <CardDescription className="text-lg text-muted-foreground">
            {message}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col lg:flex-row gap-6 p-6 h-full">
          {/* Left Column: Controls and History */}
          <div className="w-full lg:w-2/5 space-y-4 bg-gray-900 p-4 rounded-lg border border-gray-700">
            <div className="space-y-2">
              <Label htmlFor="bet-amount" className="text-gray-300 text-base">Bet Amount</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="bet-amount"
                  type="number"
                  value={betAmount.toFixed(2)}
                  onChange={(e) => handleBetAmountChange(parseFloat(e.target.value) || 0)}
                  min="1"
                  step="0.01"
                  className="text-lg text-center bg-gray-700 border-gray-600 text-white flex-grow"
                  disabled={isGameRunning}
                />
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountModifier("half")} disabled={isGameRunning}>1/2</Button>
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountModifier("double")} disabled={isGameRunning}>2x</Button>
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => user && handleBetAmountModifier("max")} disabled={isGameRunning || !user}>Max</Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="target-multiplier" className="text-gray-300 text-base">Auto Cashout Target</Label>
              <Input
                id="target-multiplier"
                type="number"
                value={targetMultiplierInput.toFixed(2)}
                onChange={(e) => handleTargetMultiplierChange(parseFloat(e.target.value) || 0)}
                min="1.01"
                step="0.01"
                className="text-lg text-center bg-gray-700 border-gray-600 text-white flex-grow"
                disabled={isGameRunning}
              />
            </div>

            {!isGameRunning && (
              <Button onClick={startGame} className="w-full text-lg py-6 bg-blue-600 hover:bg-blue-700 text-white" disabled={!user}>
                <Rocket className="mr-2 h-5 w-5" /> Start Game
              </Button>
            )}
            {isGameRunning && (
              <Button onClick={cashOut} className="w-full text-lg py-6 bg-green-500 hover:bg-green-600 text-white" disabled={isCashingOut}>
                <DollarSign className="mr-2 h-5 w-5" /> Cash Out ({currentMultiplier.toFixed(2)}x)
              </Button>
            )}
            {(gameState === "crashed" || gameState === "gameOver") && (
              <Button onClick={initializeGame} className="w-full text-lg py-6 bg-purple-600 hover:bg-purple-700 text-white">
                <Repeat2 className="mr-2 h-5 w-5" /> Play Again
              </Button>
            )}
            {!user && <p className="text-center text-sm text-red-500">Login to play</p>}

            <Separator className="bg-gray-600" />

            <div className="space-y-2">
              <h3 className="text-xl font-semibold flex items-center gap-2 text-gray-200">
                <History className="h-5 w-5" /> Recent Games
              </h3>
              <ScrollArea className="h-48 w-full rounded-md border border-gray-700 p-4 bg-gray-900">
                {gameResults.length === 0 ? (
                  <p className="text-center text-muted-foreground text-sm">No recent games.</p>
                ) : (
                  <div className="space-y-2">
                    {gameResults.map((result, index) => (
                      <div
                        key={index}
                        className={`flex justify-between items-center text-sm ${
                          result.winnings >= 0 ? "text-green-500" : "text-red-500"
                        }`}
                      >
                        <span>
                          {result.timestamp} - Bet: {result.betAmount.toLocaleString()} $FUN
                        </span>
                        <span className="font-bold">
                          {result.winnings >= 0 ? `+${result.winnings.toLocaleString()}` : result.winnings.toLocaleString()} $FUN ({result.cashOutMultiplier ? result.cashOutMultiplier.toFixed(2) : result.crashPoint.toFixed(2)}x)
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>
          </div>

          {/* Right Column: Crash Game Visuals */}
          <div className="flex-1 lg:w-3/5 flex flex-col items-center justify-center p-4 bg-gray-900 rounded-lg shadow-inner relative overflow-hidden">
            <div className="absolute inset-0 flex items-center justify-center">
              {gameState === "betting" && (
                <Rocket className="h-48 w-48 text-blue-500 opacity-30 animate-pulse" />
              )}
              {gameState === "crashed" && (
                <XCircle className="h-48 w-48 text-red-500 opacity-70 animate-scale-in" />
              )}
              {gameState === "gameOver" && lastGameOutcome === "cashed_out" && (
                <CheckCircle className="h-48 w-48 text-green-500 opacity-70 animate-scale-in" />
              )}
            </div>

            <div className="relative w-full h-full">
              <svg ref={graphRef} className="absolute inset-0 w-full h-full">
                <polyline
                  fill="none"
                  stroke={gameState === "crashed" ? "red" : "lime"}
                  strokeWidth="3"
                  points={getGraphPath()}
                />
                {isGameRunning && (
                  <Rocket
                    className="absolute text-blue-400"
                    style={{
                      left: rocketTransform.x,
                      top: rocketTransform.y,
                      transform: 'translate(-50%, -50%) rotate(-45deg)', // Adjust rotation as needed
                      transition: 'all 0.05s linear' // Smooth movement
                    }}
                    size={32}
                  />
                )}
              </svg>
            </div>

            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
              <p className={cn(
                "text-6xl font-extrabold",
                isGameRunning && "text-green-400 animate-pulse",
                gameState === "crashed" && "text-red-500",
                gameState === "gameOver" && lastGameOutcome === "cashed_out" && "text-green-500"
              )}>
                {currentMultiplier.toFixed(2)}x
              </p>
              {isGameRunning && (
                <p className="text-xl text-muted-foreground mt-2">
                  Cash out before it crashes!
                </p>
              )}
              {gameState === "crashed" && (
                <p className="text-xl text-red-300 mt-2">
                  Crashed at {crashPoint.toFixed(2)}x!
                </p>
              )}
              {gameState === "gameOver" && lastGameOutcome === "cashed_out" && (
                <p className="text-xl text-green-300 mt-2">
                  Cashed out at {currentMultiplier.toFixed(2)}x!
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {showOutcomeDisplay && lastGameOutcome && (
        <GameOutcomeDisplay
          outcome={lastGameOutcome}
          betAmount={lastGameBetAmount}
          payout={lastGamePayout}
          message={lastGameMessage}
          onPlayAgain={initializeGame}
        />
      )}
    </div>
  );
};

export default CrashGame;