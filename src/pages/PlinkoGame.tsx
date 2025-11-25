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
  const numSlots = rows + 1;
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
      case 8: baseMultipliers = [0, 0.1, 0.2, 0.5, 1, 0.5, 0.2, 0.1, 0]; break; 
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

  if (baseMultipliers.length !== numSlots) {
    console.warn(`Multiplier array for ${rows} rows and ${risk} risk has incorrect length. Expected ${numSlots}, got ${baseMultipliers.length}. Using default 1x multipliers.`);
    return Array(numSlots).fill(1);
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

  const boardRef = useRef<HTMLDivElement>(null);
  const animationFrameId = useRef<number | null>(null);
  const currentMultipliers = getMultipliers(rows[0], risk);

  // Peg positions will be an array of arrays: pegPositions[row_index][peg_index_in_row]
  const [pegPositions, setPegPositions] = useState<Array<Array<{ x: number; y: number }>>>([]);

  const calculatePegPositions = useCallback(() => {
    const numRows = rows[0];
    const boardElement = boardRef.current;
    if (!boardElement) return;

    const boardWidth = boardElement.offsetWidth;
    const boardHeight = boardElement.offsetHeight;
    const paddingX = 8; // Tailwind p-2 is 0.5rem = 8px

    const effectiveBoardWidth = boardWidth - 2 * paddingX;

    // Vertical spacing: Divide the board height into numRows + 1 sections (for rows + bottom slots)
    const verticalSpacing = boardHeight / (numRows + 1);

    // Horizontal spacing: This is the distance between the centers of adjacent pegs in a row
    // It's also the width of a "slot" at the bottom.
    const horizontalSpacing = effectiveBoardWidth / (numRows); // The horizontal spacing for a row of N pegs is W / (N-1)
    
    // We want the width of the slots at the bottom (N+1 slots) to be effectiveBoardWidth / (numRows + 1)
    const slotWidth = effectiveBoardWidth / (numRows + 1); 

    const newPegPositions: Array<Array<{ x: number; y: number }>> = [];

    // The gap between peg centers (horizontal spacing) is the slot width.
    const pegToPegSpacing = slotWidth;


    for (let i = 0; i < numRows; i++) { // i is the row index (0 to numRows-1)
      const pegsInCurrentRow = i + 1;
      const rowPegs: Array<{ x: number; y: number }> = [];

      // Calculate the starting X for the first peg in the row to center the row of pegs within the effective width
      // The total width of the peg line is (pegsInCurrentRow - 1) * pegToPegSpacing
      const rowStartX = (boardWidth / 2) - (pegsInCurrentRow - 1) * pegToPegSpacing / 2;

      for (let j = 0; j < pegsInCurrentRow; j++) { // j is the peg index within the row (0 to i)
        // x: Center of the board element + offset
        rowPegs.push({
          x: rowStartX + j * pegToPegSpacing,
          y: (i + 1) * verticalSpacing // Center of the peg vertically
        });
      }
      newPegPositions.push(rowPegs);
    }
    setPegPositions(newPegPositions);
  }, [rows]);

  useEffect(() => {
    if (boardRef.current) {
      calculatePegPositions();
      const handleResize = () => calculatePegPositions();
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, [calculatePegPositions, boardRef.current]);


  const initializeGame = useCallback(() => {
    setGameState("betting");
    setFinalMultiplier(null);
    setChipPosition(null);
    setFinalMultiplierIndex(null);
    setMessage("Place your bet and drop the chip!");
    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
      animationFrameId.current = null;
    }
  }, []);

  useEffect(() => {
    // Re-calculate peg positions and re-initialize if rows or risk changes
    if (boardRef.current) {
        calculatePegPositions();
    }
    initializeGame();
  }, [initializeGame, rows[0], risk, calculatePegPositions]); 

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

  const addGameResult = (multiplier: number, totalWinnings: number) => {
    const newResult: GameResult = {
      betAmount,
      multiplier,
      winnings: totalWinnings - betAmount, // Store net winnings
      timestamp: new Date().toLocaleTimeString(),
      risk,
      rows: rows[0],
    };
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10)); // Keep last 10 results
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

    updateBalance(-betAmount);
    setGameState("dropping");
    setMessage("Chip is dropping...");
    setFinalMultiplier(null);
    setFinalMultiplierIndex(null);

    if (!boardRef.current || pegPositions.length === 0) {
        toast.error("Board not initialized. Try adjusting rows/risk.");
        return;
    }

    if (animationFrameId.current) {
      cancelAnimationFrame(animationFrameId.current);
    }

    const numRows = rows[0];
    const boardHeight = boardRef.current.offsetHeight;
    const boardWidth = boardRef.current.offsetWidth;
    const verticalSpacing = boardHeight / (numRows + 1);

    // --- FIXED Core Plinko/Galton Board Logic ---

    // 1. Determine the FINAL slot index (R - number of right bounces)
    let finalSlotIndex = 0;
    const bounceDecisions: boolean[] = []; // true for right, false for left

    for (let i = 0; i < numRows; i++) {
        const moveRight = Math.random() < 0.5; // 50% chance for L/R bounce
        bounceDecisions.push(moveRight);
        if (moveRight) {
            finalSlotIndex++; // R increases
        }
    }
    
    // finalSlotIndex is R (number of right bounces, 0 to numRows)

    // 2. Calculate the path points using the determined bounce sequence and pre-calculated peg coordinates

    const pathPoints: Array<{ x: number; y: number }> = [];

    // A. Starting point (top center of the board)
    pathPoints.push({ 
        x: boardWidth / 2, // Center of the board element
        y: verticalSpacing / 2 
    }); 

    let currentRightBounces = 0;
    for (let i = 0; i < numRows; i++) { // For each row of pegs (i=0 to numRows-1)
        const moveRight = bounceDecisions[i];
        
        // The chip hits a peg in row i+1 (which is pegPositions[i])
        // The index of the peg to hit is the current total number of right bounces (R)
        const pegRowIndex = i; // pegPositions index
        const pegIndexInRow = currentRightBounces; // j index within the peg row (0 to i)

        // Ensure peg position exists before adding to path
        if (pegPositions[pegRowIndex] && pegPositions[pegRowIndex][pegIndexInRow]) {
            // Add the position of the peg *just hit*
            pathPoints.push(pegPositions[pegRowIndex][pegIndexInRow]);
        } else {
            // Should not happen if calculatePegPositions is correct, but safe check
             console.error(`Error: Peg position for row ${pegRowIndex} index ${pegIndexInRow} is missing.`);
             // Stop animation/path generation if critical error
             return;
        }

        // Increment R for the *next* row
        if (moveRight) {
            currentRightBounces++;
        }
    }

    // B. Final landing point (center of the final multiplier slot)
    // The X position is determined by the last peg's X.
    const lastPegPos = pathPoints[pathPoints.length - 1];
    const finalXPos = lastPegPos.x;
    const finalYPos = boardHeight - verticalSpacing / 2; // Land in the middle of the bottom slot area
    pathPoints.push({ x: finalXPos, y: finalYPos });
    
    
    let currentPathIndex = 0;
    let segmentStartTime: DOMHighResTimeStamp | null = null;
    const animationDurationPerSegment = 100; // ms for chip to move between path points (Faster for better feel)

    const animateChipPath = (timestamp: DOMHighResTimeStamp) => {
        if (!segmentStartTime) segmentStartTime = timestamp;
        const elapsed = timestamp - segmentStartTime;

        // Calculate progress within the current segment
        const segmentProgress = elapsed / animationDurationPerSegment;

        if (currentPathIndex < pathPoints.length - 1) {
            const startPoint = pathPoints[currentPathIndex];
            const endPoint = pathPoints[currentPathIndex + 1];

            if (segmentProgress < 1) {
                // Interpolate
                const interpolatedX = startPoint.x + (endPoint.x - startPoint.x) * segmentProgress;
                const interpolatedY = startPoint.y + (endPoint.y - startPoint.y) * segmentProgress;
                setChipPosition({ x: interpolatedX, y: interpolatedY });
            } else {
                // Segment finished, move to next point
                currentPathIndex++;
                segmentStartTime = timestamp;
                setChipPosition(endPoint); // Snap to the peg's center before starting next segment
            }
            
            animationFrameId.current = requestAnimationFrame(animateChipPath);
        } else {
            // Animation finished, chip landed
            setChipPosition(pathPoints[pathPoints.length - 1]); // Ensure final position is exact

            const landedMultiplier = currentMultipliers[finalSlotIndex];
            const houseEdgeFactor = 1 - (globalSettings.globalHouseEdge / 100);
            const totalWinnings = betAmount * landedMultiplier * houseEdgeFactor;

            updateBalance(totalWinnings);
            setFinalMultiplier(landedMultiplier);
            setFinalMultiplierIndex(finalSlotIndex);
            setGameState("gameOver");
            const netWinnings = totalWinnings - betAmount;
            const messageText = `Landed on ${landedMultiplier.toFixed(2)}x! You ${netWinnings >= 0 ? "won" : "lost"} ${Math.abs(netWinnings).toLocaleString()} $FUN.`;
            setMessage(messageText);
            toast.success(`You ${netWinnings >= 0 ? "won" : "lost"} ${Math.abs(netWinnings).toLocaleString()} $FUN!`);
            addGameResult(landedMultiplier, totalWinnings);
            animationFrameId.current = null;
        }
    };

    animationFrameId.current = requestAnimationFrame(animateChipPath);

  }, [betAmount, user, updateBalance, rows, risk, currentMultipliers, globalSettings.globalHouseEdge, pegPositions]);

  // Generate pegs for the board
  const renderPegs = () => {
    const pegDiameter = 8;
    return pegPositions.flat().map((pos, index) => (
      <div
        key={`peg-${index}`}
        className="absolute w-2 h-2 bg-gray-400 rounded-full z-10" // Increased z-index
        style={{
          left: `${pos.x - pegDiameter / 2}px`,
          top: `${pos.y - pegDiameter / 2}px`,
        }}
      />
    ));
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
                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(1)} disabled={gameState !== "betting"}>1</Button>
                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(10)} disabled={gameState !== "betting"}>10</Button>
                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(100)} disabled={gameState !== "betting"}>100</Button>
                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(1000)} disabled={gameState !== "betting"}>1000</Button>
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
                  className="absolute w-5 h-5 bg-white rounded-full shadow-lg transition-transform duration-75 ease-linear z-20"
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
                  Total Winnings: {(betAmount * finalMultiplier * (1 - (globalSettings.globalHouseEdge / 100))).toLocaleString()} $FUN
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PlinkoGame;