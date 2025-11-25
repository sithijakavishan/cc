"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { History, Play, DollarSign, ChevronUp, ChevronDown } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay";

interface GameResult {
  betAmount: number;
  multiplier: number;
  winnings: number;
  timestamp: string;
  risk: "low" | "medium" | "high";
  rows: number;
}

type RiskLevel = "low" | "medium" | "high";

// Multiplier configurations based on rows and risk
const getMultipliers = (rows: number, risk: RiskLevel): number[] => {
  // These are approximations based on typical Plinko games and the image provided.
  // The number of slots at the bottom is always `rows + 1`.
  const numSlots = rows + 1;
  const middleIndex = Math.floor(numSlots / 2);

  let baseMultipliers: number[] = [];

  if (risk === "low") {
    switch (rows) {
      case 8: baseMultipliers = [0.5, 1, 1.1, 1.2, 1.5, 1.2, 1.1, 1, 0.5]; break;
      case 9: baseMultipliers = [0.5, 1, 1.1, 1.2, 1.3, 1.2, 1.1, 1, 0.5]; break;
      case 10: baseMultipliers = [0.5, 1, 1.1, 1.2, 1.3, 1.4, 1.3, 1.2, 1.1, 1, 0.5]; break;
      case 11: baseMultipliers = [0.5, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.4, 1.3, 1.2, 1.1, 1, 0.5]; break;
      case 12: baseMultipliers = [0.5, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.5, 1.4, 1.3, 1.2, 1.1, 1, 0.5]; break;
      case 13: baseMultipliers = [0.5, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.6, 1.5, 1.4, 1.3, 1.2, 1.1, 1, 0.5]; break;
      case 14: baseMultipliers = [0.5, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.7, 1.6, 1.5, 1.4, 1.3, 1.2, 1.1, 1, 0.5]; break;
      case 15: baseMultipliers = [0.5, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 1.8, 1.7, 1.6, 1.5, 1.4, 1.3, 1.2, 1.1, 1, 0.5]; break;
      case 16: baseMultipliers = [0.5, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2, 1.9, 1.8, 1.7, 1.6, 1.5, 1.4, 1.3, 1.2, 1.1, 1, 0.5]; break;
      default: baseMultipliers = Array(numSlots).fill(1); break;
    }
  } else if (risk === "medium") {
    switch (rows) {
      case 8: baseMultipliers = [0.2, 0.5, 1, 1.5, 2, 1.5, 1, 0.5, 0.2]; break;
      case 9: baseMultipliers = [0.2, 0.5, 1, 1.5, 2, 2.5, 2, 1.5, 1, 0.5, 0.2]; break;
      case 10: baseMultipliers = [0.2, 0.5, 1, 1.5, 2, 2.5, 3, 2.5, 2, 1.5, 1, 0.5, 0.2]; break;
      case 11: baseMultipliers = [0.2, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 3, 2.5, 2, 1.5, 1, 0.5, 0.2]; break;
      case 12: baseMultipliers = [0.2, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5, 0.2]; break;
      case 13: baseMultipliers = [0.2, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5, 0.2]; break;
      case 14: baseMultipliers = [0.2, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5, 0.2]; break;
      case 15: baseMultipliers = [0.2, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5, 0.2]; break;
      case 16: baseMultipliers = [0.2, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 5.5, 5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5, 0.2]; break;
      default: baseMultipliers = Array(numSlots).fill(1); break;
    }
  } else { // high risk
    switch (rows) {
      case 8: baseMultipliers = [0, 0.1, 0.2, 0.5, 1, 0.5, 0.2, 0.1, 0]; break; // Example: 0 for very low chance
      case 9: baseMultipliers = [0, 0.1, 0.2, 0.5, 1, 1.5, 1, 0.5, 0.2, 0.1, 0]; break;
      case 10: baseMultipliers = [0, 0.1, 0.2, 0.5, 1, 1.5, 2, 1.5, 1, 0.5, 0.2, 0.1, 0]; break;
      case 11: baseMultipliers = [0, 0.1, 0.2, 0.5, 1, 1.5, 2, 2.5, 2, 1.5, 1, 0.5, 0.2, 0.1, 0]; break;
      case 12: baseMultipliers = [0, 0.1, 0.2, 0.5, 1, 1.5, 2, 2.5, 3, 2.5, 2, 1.5, 1, 0.5, 0.2, 0.1, 0]; break;
      case 13: baseMultipliers = [0, 0.1, 0.2, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 3, 2.5, 2, 1.5, 1, 0.5, 0.2, 0.1, 0]; break;
      case 14: baseMultipliers = [0, 0.1, 0.2, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5, 0.2, 0.1, 0]; break;
      case 15: baseMultipliers = [0, 0.1, 0.2, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5, 0.2, 0.1, 0]; break;
      case 16: baseMultipliers = [0, 0.1, 0.2, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5, 0.2, 0.1, 0]; break;
      default: baseMultipliers = Array(numSlots).fill(1); break;
    }
  }

  // Ensure the array has the correct number of slots
  if (baseMultipliers.length !== numSlots) {
    console.warn(`Multiplier array for ${rows} rows and ${risk} risk has incorrect length. Expected ${numSlots}, got ${baseMultipliers.length}. Adjusting.`);
    // Simple adjustment: pad with 1s or truncate
    if (baseMultipliers.length < numSlots) {
      const diff = numSlots - baseMultipliers.length;
      const pad = Array(diff).fill(1);
      baseMultipliers = [...baseMultipliers.slice(0, middleIndex), ...pad, ...baseMultipliers.slice(middleIndex)];
    } else if (baseMultipliers.length > numSlots) {
      baseMultipliers = baseMultipliers.slice(0, numSlots);
    }
  }
  return baseMultipliers;
};

const PlinkoGame = () => {
  const { user, updateBalance, globalSettings } = useAuth();
  const [betAmount, setBetAmount] = useState<number>(1);
  const [risk, setRisk] = useState<RiskLevel>("medium");
  const [rows, setRows] = useState<number[]>([10]); // Slider value for rows
  const [gameState, setGameState] = useState<"betting" | "dropping" | "gameOver">("betting");
  const [finalMultiplier, setFinalMultiplier] = useState<number | null>(null);
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [chipPosition, setChipPosition] = useState<{ x: number; y: number } | null>(null);
  const [finalMultiplierIndex, setFinalMultiplierIndex] = useState<number | null>(null);
  const [message, setMessage] = useState<string>("Place your bet and drop the chip!");

  // State for GameOutcomeDisplay
  const [lastGameOutcome, setLastGameOutcome] = useState<"win" | "lose" | "push" | "cashed_out" | null>(null);
  const [lastGamePayout, setLastGamePayout] = useState<number>(0);
  const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0);
  const [lastGameMessage, setLastGameMessage] = useState<string>("");
  const [showOutcomeDisplay, setShowOutcomeDisplay] = useState(false);

  const boardRef = useRef<HTMLDivElement>(null);
  const animationFrameId = useRef<number | null>(null);
  const currentMultipliers = getMultipliers(rows[0], risk);

  const initializeGame = useCallback(() => {
    setGameState("betting");
    setFinalMultiplier(null);
    setChipPosition(null);
    setFinalMultiplierIndex(null);
    setMessage("Place your bet and drop the chip!");
    setLastGameOutcome(null);
    setLastGameMessage("");
    setShowOutcomeDisplay(false);
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
      animationFrameId.current = null;
    }
  }, []);

  useEffect(() => {
    initializeGame();
  }, [initializeGame, rows[0], risk]); // Re-initialize if rows or risk changes

  const handleBetAmountChange = (value: number) => {
    if (gameState === "betting") {
      setBetAmount(Math.max(1, Math.floor(value)));
    }
  };

  const handleQuickBet = (value: number) => {
    if (gameState === "betting") {
      setBetAmount(value);
    }
  };

  const handleBetAmountModifier = (modifier: "half" | "double" | "up" | "down") => {
    if (gameState !== "betting") return;
    setBetAmount(prev => {
      let newAmount = prev;
      if (modifier === "half") newAmount = Math.max(1, Math.floor(prev / 2));
      if (modifier === "double") newAmount = prev * 2;
      if (modifier === "up") newAmount = prev + 1;
      if (modifier === "down") newAmount = Math.max(1, prev - 1);
      return newAmount;
    });
  };

  const dropChip = useCallback(() => {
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

    updateBalance(-betAmount); // Deduct bet immediately
    setGameState("dropping");
    setMessage("Chip is dropping...");
    setFinalMultiplier(null);
    setFinalMultiplierIndex(null);
    setLastGameOutcome(null);
    setLastGameMessage("");
    setShowOutcomeDisplay(false);

    if (!boardRef.current) return;

    const boardWidth = boardRef.current.offsetWidth;
    const boardHeight = boardRef.current.offsetHeight;
    const chipSize = 20; // px, approximate chip size
    const pegSpacingX = boardWidth / (rows[0] + 1); // Horizontal spacing between pegs
    const pegSpacingY = boardHeight / (rows[0] + 2); // Vertical spacing between rows of pegs

    // Start position: top center of the board
    let currentX = boardWidth / 2 - chipSize / 2;
    let currentY = pegSpacingY / 2; // Start slightly below the top edge

    let currentRow = 0;
    let currentColumn = Math.floor(rows[0] / 2); // Start column index for the first row of pegs

    const animationSpeed = 10; // How many frames per row
    let frameCount = 0;

    const animateChip = () => {
      if (currentRow >= rows[0]) {
        // Chip has reached the bottom
        const finalSlotIndex = Math.max(0, Math.min(currentMultipliers.length - 1, currentColumn));
        const landedMultiplier = currentMultipliers[finalSlotIndex];
        const houseEdgeFactor = 1 - (globalSettings.globalHouseEdge / 100);
        const winnings = betAmount * landedMultiplier * houseEdgeFactor;
        
        updateBalance(winnings);
        setFinalMultiplier(landedMultiplier);
        setFinalMultiplierIndex(finalSlotIndex);
        setGameState("gameOver");
        const messageText = `Landed on ${landedMultiplier.toFixed(2)}x! You won ${winnings.toLocaleString()} $FUN.`;
        setMessage(messageText);
        toast.success(`You won ${winnings.toLocaleString()} $FUN!`);
        addGameResult(landedMultiplier, winnings);

        setLastGameOutcome(landedMultiplier >= 1 ? "win" : "lose");
        setLastGamePayout(winnings - betAmount);
        setLastGameBetAmount(betAmount);
        setLastGameMessage(messageText);

        setTimeout(() => {
          setShowOutcomeDisplay(true);
        }, 1000); // 1 second delay for outcome display

        animationFrameId.current = null;
        return;
      }

      frameCount++;
      if (frameCount % animationSpeed === 0) {
        // Simulate hitting a peg and moving left/right
        const moveRight = Math.random() < 0.5;
        currentColumn += moveRight ? 1 : -1;
        currentColumn = Math.max(0, Math.min(currentRow + 1, currentColumn)); // Keep within bounds of current row's pegs

        currentRow++;
        frameCount = 0;
      }

      // Calculate visual position based on current row and column
      const pegsInCurrentRow = currentRow + 1;
      const rowStartX = (boardWidth - (pegsInCurrentRow * pegSpacingX)) / 2;
      const targetX = rowStartX + currentColumn * pegSpacingX;
      const targetY = (currentRow + 1) * pegSpacingY;

      // Smoothly interpolate towards target position
      const lerpFactor = 0.2; // Adjust for smoother/faster movement
      currentX += (targetX - currentX) * lerpFactor;
      currentY += (targetY - currentY) * lerpFactor;

      setChipPosition({ x: currentX, y: currentY });
      animationFrameId.current = requestAnimationFrame(animateChip);
    };

    animationFrameId.current = requestAnimationFrame(animateChip);

  }, [betAmount, user, updateBalance, rows, risk, currentMultipliers, globalSettings.globalHouseEdge]);

  const addGameResult = (multiplier: number, winnings: number) => {
    const newResult: GameResult = {
      betAmount,
      multiplier,
      winnings: winnings - betAmount, // Store net winnings
      timestamp: new Date().toLocaleTimeString(),
      risk,
      rows: rows[0],
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10)); // Keep last 10 results
  };

  // Generate pegs for the board
  const renderPegs = () => {
    const pegs = [];
    const numRows = rows[0];
    const pegSize = 8; // px
    const verticalSpacing = 40; // px between rows
    const horizontalSpacing = 40; // px between pegs in a row

    for (let i = 0; i < numRows; i++) {
      const numPegsInRow = i + 1;
      const rowWidth = numPegsInRow * pegSize + (numPegsInRow - 1) * horizontalSpacing;
      const startX = `calc(50% - ${rowWidth / 2}px)`;
      const startY = `${i * verticalSpacing + 20}px`; // Offset from top

      for (let j = 0; j < numPegsInRow; j++) {
        pegs.push(
          <div
            key={`peg-${i}-${j}`}
            className="absolute w-2 h-2 bg-gray-400 rounded-full"
            style={{
              left: `calc(${startX} + ${j * (pegSize + horizontalSpacing)}px)`,
              top: startY,
            }}
          />
        );
      }
    }
    return pegs;
  };

  const getMultiplierColor = (multiplier: number) => {
    if (multiplier <= 0.5) return "bg-red-600";
    if (multiplier < 1) return "bg-orange-500";
    if (multiplier === 1) return "bg-yellow-500";
    if (multiplier < 2) return "bg-green-500";
    return "bg-green-700";
  };

  return (
    <div className="min-h-[calc(100vh-160px)] flex flex-col items-center justify-center p-4 bg-gray-900 text-white">
      <Card className="w-full max-w-6xl bg-gray-800 border-gray-700 shadow-2xl">
        <CardHeader className="text-center bg-gray-700 rounded-t-lg p-4">
          <CardTitle className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
            Plinko
          </CardTitle>
          <CardDescription className="text-lg text-muted-foreground">
            Drop the chip and watch it bounce to a multiplier!
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
          {/* Left Column: Controls and History */}
          <div className="lg:col-span-1 space-y-6">
            {/* Bet Amount */}
            <div className="space-y-2">
              <Label htmlFor="bet-amount" className="text-gray-300">Amount</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="bet-amount"
                  type="number"
                  value={betAmount}
                  onChange={(e) => handleBetAmountChange(parseFloat(e.target.value) || 0)}
                  min="1"
                  step="1"
                  className="text-lg text-center bg-gray-900 border-gray-600 text-white flex-grow"
                  disabled={gameState !== "betting"}
                />
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountModifier("half")} disabled={gameState !== "betting"}>/2</Button>
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountModifier("double")} disabled={gameState !== "betting"}>x2</Button>
                <div className="flex flex-col">
                  <Button variant="outline" size="xs" className="bg-gray-600 hover:bg-gray-500 text-white h-6" onClick={() => handleBetAmountModifier("up")} disabled={gameState !== "betting"}>
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="xs" className="bg-gray-600 hover:bg-gray-500 text-white h-6" onClick={() => handleBetAmountModifier("down")} disabled={gameState !== "betting"}>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="flex gap-2 mt-2">
                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(0.001)} disabled={gameState !== "betting"}>0.001</Button>
                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(0.01)} disabled={gameState !== "betting"}>0.01</Button>
                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(0.1)} disabled={gameState !== "betting"}>0.1</Button>
                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(1)} disabled={gameState !== "betting"}>1</Button>
              </div>
            </div>

            {/* Risk Level */}
            <div className="space-y-2">
              <Label className="text-gray-300">Risk</Label>
              <div className="flex gap-2">
                <Button
                  variant={risk === "low" ? "default" : "outline"}
                  className={cn("flex-1", risk === "low" ? "bg-green-600 hover:bg-green-700" : "bg-gray-600 hover:bg-gray-500 text-white")}
                  onClick={() => setRisk("low")}
                  disabled={gameState !== "betting"}
                >
                  Low
                </Button>
                <Button
                  variant={risk === "medium" ? "default" : "outline"}
                  className={cn("flex-1", risk === "medium" ? "bg-yellow-600 hover:bg-yellow-700" : "bg-gray-600 hover:bg-gray-500 text-white")}
                  onClick={() => setRisk("medium")}
                  disabled={gameState !== "betting"}
                >
                  Medium
                </Button>
                <Button
                  variant={risk === "high" ? "default" : "outline"}
                  className={cn("flex-1", risk === "high" ? "bg-red-600 hover:bg-red-700" : "bg-gray-600 hover:bg-gray-500 text-white")}
                  onClick={() => setRisk("high")}
                  disabled={gameState !== "betting"}
                >
                  High
                </Button>
              </div>
            </div>

            {/* Rows Slider */}
            <div className="space-y-2">
              <Label className="text-gray-300">Rows ({rows[0]})</Label>
              <Slider
                min={8}
                max={16}
                step={1}
                value={rows}
                onValueChange={setRows}
                className="w-full"
                disabled={gameState !== "betting"}
              />
            </div>

            {/* Bet Button */}
            <Button onClick={dropChip} className="w-full text-lg py-6 bg-green-600 hover:bg-green-700 text-white" disabled={!user || gameState !== "betting"}>
              <Play className="mr-2 h-5 w-5" /> Bet
            </Button>
            {!user && <p className="text-center text-sm text-red-500">Login to play</p>}

            <Separator className="bg-gray-600" />

            {/* Recent Games History */}
            <div className="space-y-2">
              <h3 className="text-xl font-semibold flex items-center gap-2 text-gray-200">
                <History className="h-5 w-5" /> Recent Games
              </h3>
              <ScrollArea className="h-48 w-full rounded-md border border-gray-700 p-4 bg-gray-900">
                {gameResults.length === 0 ? (
                  <p className="text-center text-muted-foreground">No recent games.</p>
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
                          {result.timestamp} - Bet: {result.betAmount.toLocaleString()} $FUN, {result.risk.toUpperCase()} ({result.rows}R)
                        </span>
                        <span className="font-bold">
                          {result.winnings >= 0 ? `+${result.winnings.toLocaleString()}` : result.winnings.toLocaleString()} $FUN ({result.multiplier.toFixed(2)}x)
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>
          </div>

          {/* Right Column: Plinko Board */}
          <div className="lg:col-span-2 flex flex-col items-center justify-center p-4 bg-gray-900 rounded-lg shadow-inner relative overflow-hidden">
            <div ref={boardRef} className="relative w-full max-w-lg aspect-square flex flex-col justify-between items-center p-4">
              {/* Pegs */}
              {renderPegs()}

              {/* Chip */}
              {chipPosition && (
                <div
                  className="absolute w-5 h-5 bg-white rounded-full shadow-lg transition-transform duration-75 ease-linear"
                  style={{
                    left: chipPosition.x,
                    top: chipPosition.y,
                    transform: 'translate(-50%, -50%)', // Center the chip
                  }}
                ></div>
              )}

              {/* Multiplier Slots */}
              <div className="absolute bottom-0 left-0 right-0 flex justify-center gap-1 p-2">
                {currentMultipliers.map((mult, index) => (
                  <div
                    key={index}
                    className={cn(
                      "flex-1 text-center text-xs font-bold py-2 rounded-md",
                      getMultiplierColor(mult),
                      finalMultiplierIndex === index && gameState === "gameOver" && "ring-4 ring-white ring-offset-2 ring-offset-gray-900",
                      "text-white"
                    )}
                  >
                    {mult.toFixed(2)}x
                  </div>
                ))}
              </div>
            </div>
            {gameState === "gameOver" && finalMultiplier !== null && (
              <div className="mt-4 text-center">
                <p className="text-2xl font-bold text-green-500">
                  You landed on {finalMultiplier.toFixed(2)}x!
                </p>
                <p className="text-xl font-semibold text-yellow-400">
                  Total Winnings: {(betAmount * finalMultiplier).toLocaleString()} $FUN
                </p>
              </div>
            )}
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

export default PlinkoGame;