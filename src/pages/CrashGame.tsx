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
  const [gameState, setGameState] = useState<"betting" | "playing" | "crashed" | "gameOver">("betting");
  const [currentMultiplier, setCurrentMultiplier] = useState<number>(1.0);
  const [cashOutMultiplier, setCashOutMultiplier] = useState<number | null>(null);
  const [crashPoint, setCrashPoint] = useState<number>(0);
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [isCashingOut, setIsCashingOut] = useState<boolean>(false);

  // Animation related states
  const animationFrameId = useRef<number | null>(null);
  const startTime = useRef<DOMHighResTimeStamp | null>(null);
  const lastUpdateTime = useRef<DOMHighResTimeStamp | null>(null);
  const graphPoints = useRef<Array<{ x: number; y: number }>>([]);
  const graphRef = useRef<SVGSVGElement>(null);

  // GameOutcomeDisplay states
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false);
  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0);
  const [lastGameMessage, setLastGameMessage] = useState<string>("");

  const initializeGame = useCallback(() => {
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }
    animationFrameId.current = null;
    startTime.current = null;
    lastUpdateTime.current = null;
    graphPoints.current = [];
    setGameState("betting");
    setCurrentMultiplier(1.0);
    setCashOutMultiplier(null);
    setCrashPoint(0);
    setIsCashingOut(false);
    setShowOutcomeDisplay(false);
    setLastGameOutcome(null);
    setLastGamePayout(0);
    setLastGameBetAmount(0);
    setLastGameMessage("");
  }, []);

  useEffect(() => {
    initializeGame();
    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [initializeGame]);

  const calculateCrashPoint = useCallback(() => {
    const houseEdgeDecimal = globalSettings.globalHouseEdge / 100;
    
    let u = Math.random(); // Random number between 0 (inclusive) and 1 (exclusive)

    // Calculate the crash point using the formula that incorporates house edge
    // This formula ensures the expected value of the game is (1 - houseEdgeDecimal)
    let crash = (1 - houseEdgeDecimal) / (1 - u);

    console.log("--- Crash Point Calculation Debug ---");
    console.log("Random (u):", u);
    console.log("House Edge Decimal:", houseEdgeDecimal);
    console.log("Raw Crash (before min/max):", crash);

    // Ensure minimum crash point is 1.01x
    crash = Math.max(1.01, crash);

    // Cap at MAX_CRASH_MULTIPLIER
    crash = Math.min(crash, MAX_CRASH_MULTIPLIER);

    // Round to 2 decimal places for display and consistency
    const finalCrashPoint = parseFloat(crash.toFixed(2));
    console.log("Final Crash Point:", finalCrashPoint);
    console.log("-----------------------------------");

    return finalCrashPoint;
  }, [globalSettings.globalHouseEdge]);

  const endGame = useCallback((outcome: "cashed_out" | "crashed", finalMultiplier: number | null, bet: number, crashAt: number, message: string) => {
    setGameState("gameOver");
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }

    let netChange = 0;
    let displayOutcome: "win" | "lose" | "push" | "cashed_out";

    if (outcome === "cashed_out" && finalMultiplier !== null) {
      // Winnings are calculated based on the cashed out multiplier,
      // but the house edge is already factored into the crash point distribution.
      // So, the payout is simply bet * multiplier - bet.
      netChange = (bet * finalMultiplier) - bet;
      updateBalance(netChange);
      toast.success(`Cashed out at ${finalMultiplier.toFixed(2)}x! Gained ${netChange.toLocaleString()} $FUN.`);
      displayOutcome = "cashed_out";
    } else { // crashed
      netChange = -bet;
      updateBalance(netChange);
      toast.error(`Crashed at ${crashAt.toFixed(2)}x! Lost ${bet.toLocaleString()} $FUN.`);
      displayOutcome = "lose";
    }

    const newResult: GameResult = {
      betAmount: bet,
      cashOutMultiplier: finalMultiplier,
      crashPoint: crashAt,
      winnings: netChange,
      timestamp: new Date().toLocaleTimeString(),
      outcome: outcome,
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));

    setLastGameOutcome(displayOutcome);
    setLastGamePayout(netChange);
    setLastGameBetAmount(bet);
    setLastGameMessage(message);
    setShowOutcomeDisplay(true);
  }, [updateBalance]);

  const updateMultiplier = useCallback((timestamp: DOMHighResTimeStamp) => {
    if (!startTime.current) {
      startTime.current = timestamp;
      lastUpdateTime.current = timestamp;
    }

    const elapsed = timestamp - startTime.current;
    // Multiplier growth function (can be adjusted for different curves)
    // Example: logarithmic growth for slower start, faster acceleration
    const newMultiplier = 1 + Math.pow(elapsed / 1000, 1.5) * 0.1; // Adjust constants for speed/curve

    setCurrentMultiplier(newMultiplier);

    // Update graph points
    if (graphRef.current) {
      const svgWidth = graphRef.current.clientWidth;
      const svgHeight = graphRef.current.clientHeight;

      const maxTime = 10000; // Max time for graph x-axis (10 seconds)
      const maxMultiplierForGraph = 10; // Max multiplier for graph y-axis (adjust as needed)

      const x = (elapsed / maxTime) * svgWidth;
      const y = svgHeight - (Math.min(newMultiplier, maxMultiplierForGraph) / maxMultiplierForGraph) * svgHeight;
      
      graphPoints.current.push({ x, y });
      // Keep only recent points for performance and visual clarity
      if (graphPoints.current.length > 200) {
        graphPoints.current.shift();
      }
    }

    if (newMultiplier >= crashPoint) {
      setGameState("crashed");
      endGame("crashed", null, betAmount, crashPoint, `Crashed at ${crashPoint.toFixed(2)}x!`);
      return;
    }

    animationFrameId.current = requestAnimationFrame(updateMultiplier);
  }, [crashPoint, betAmount, endGame]);

  const startGame = () => {
    if (!user) {
      toast.error("You must be logged in to play.");
      return;
    }
    if (betAmount <= 0 || isNaN(betAmount)) {
      toast.error("Bet amount must be positive.");
      return;
    }
    if (user.balance < betAmount) {
      toast.error("Insufficient funds.");
      return;
    }

    initializeGame(); // Reset game state
    updateBalance(-betAmount); // Deduct bet immediately
    setLastGameBetAmount(betAmount); // Store for outcome display
    setCrashPoint(calculateCrashPoint());
    setGameState("playing");
    toast.info(`Game started! Bet: ${betAmount} $FUN. Good luck!`);
    animationFrameId.current = requestAnimationFrame(updateMultiplier);
  };

  const cashOut = () => {
    if (gameState !== "playing" || isCashingOut) return;
    if (currentMultiplier <= 1.0) {
      toast.error("Cannot cash out below 1.0x.");
      return;
    }

    setIsCashingOut(true); // Prevent multiple cash-outs
    setCashOutMultiplier(currentMultiplier);
    endGame("cashed_out", currentMultiplier, betAmount, crashPoint, `Cashed out at ${currentMultiplier.toFixed(2)}x!`);
  };

  const handleBetAmountChange = (value: number) => {
    if (gameState === "betting") {
      setBetAmount(Math.max(1, parseFloat(value.toFixed(2))));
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
            Bet, watch the multiplier rise, and cash out before it crashes!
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
                  disabled={gameState !== "betting"}
                />
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountModifier("half")} disabled={gameState !== "betting"}>1/2</Button>
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountModifier("double")} disabled={gameState !== "betting"}>2x</Button>
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => user && handleBetAmountModifier("max")} disabled={gameState !== "betting" || !user}>Max</Button>
              </div>
            </div>

            {gameState === "betting" && (
              <Button onClick={startGame} className="w-full text-lg py-6 bg-blue-600 hover:bg-blue-700 text-white" disabled={!user}>
                <Rocket className="mr-2 h-5 w-5" /> Start Game
              </Button>
            )}
            {gameState === "playing" && (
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
                {gameState === "playing" && (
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
                gameState === "playing" && "text-green-400 animate-pulse",
                gameState === "crashed" && "text-red-500",
                gameState === "gameOver" && lastGameOutcome === "cashed_out" && "text-green-500"
              )}>
                {currentMultiplier.toFixed(2)}x
              </p>
              {gameState === "playing" && (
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
                  Cashed out at {cashOutMultiplier?.toFixed(2)}x!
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