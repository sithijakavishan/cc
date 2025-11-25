"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { History, Play, DollarSign, ChevronUp, ChevronDown, Repeat2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";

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

interface GameResult {
  betAmount: number;
  multiplier: number;
  winnings: number;
  timestamp: string;
  risk: "low" | "medium" | "high";
  rows: number;
}

type RiskLevel = "low" | "medium" | "high";

// --- FIXED: Dynamic Multiplier Calculation ---
const getMultipliers = (rows: number, risk: RiskLevel): number[] => {
    const numSlots = rows + 1;
    const multipliers: number[] = [];
    let totalProbability = 0; // Should sum to 1

    // 1. Calculate the probability of landing in each slot (index k = number of right bounces)
    // P(k) = nCk(rows, k) * (0.5)^rows
    const halfPowerRows = Math.pow(0.5, rows);

    for (let k = 0; k < numSlots; k++) {
        const combinations = nCk(rows, k);
        const probability = combinations * halfPowerRows;
        multipliers.push(probability);
        totalProbability += probability;
    }
    
    // 2. Determine base payouts (1 / Probability_k, scaled by a factor for risk)
    // The house edge is applied externally, so we aim for an expected return close to 1 here.
    const riskFactor = 1.05; // Base factor (slight loss)
    let scalingFactor = 1;

    if (risk === "low") scalingFactor = 1.0 / riskFactor; // Lower variance, lower max payout
    else if (risk === "medium") scalingFactor = 1.5 / riskFactor;
    else if (risk === "high") scalingFactor = 2.5 / riskFactor; // Higher variance, higher max payout

    // Adjust multipliers based on risk
    const finalMultipliers = multipliers.map(prob => {
        // Use an inverse probability model, scaled by risk and probability itself for better distribution
        const inverseProb = 1 / prob;
        let finalMult = inverseProb * (prob / totalProbability) * scalingFactor * 0.98; // 0.98 to maintain slight inherent loss

        // Scale center values down heavily for low risk, scale edge values up heavily for high risk
        if (risk === "low") {
            finalMult = Math.min(2.0, finalMult * 0.4); 
            if (finalMult < 1 && prob > 0.1) finalMult = 1; // Low risk guarantee a break-even for central slots
        } else if (risk === "high") {
            finalMult = finalMult * 1.5;
        }

        // Apply visual smoothing/minimums
        if (finalMult < 0.2) finalMult = 0;
        else if (finalMult < 0.5) finalMult = 0.2;
        
        return Math.max(0.01, parseFloat(finalMult.toFixed(2)));
    });

    // Final balance check: Recalculate and scale to ensure the expected value is reasonably balanced (sum(P*M) approx 1)
    const expectedValue = finalMultipliers.reduce((sum, mult, index) => sum + mult * multipliers[index], 0);
    const requiredAdjustment = 1.0 / expectedValue;
    
    const trulyFinalMultipliers = finalMultipliers.map(m => {
        let adjustedMult = m * requiredAdjustment;
        
        // Final risk-specific tuning
        if (risk === "low") {
             // Low risk should have minimal large payouts
             adjustedMult = Math.min(adjustedMult, 2.0); 
        } else if (risk === "medium") {
            adjustedMult = Math.min(adjustedMult, 10);
        }

        // Apply minimums again, especially 0x on the edge for high risk
        if (adjustedMult < 0.01) return 0;

        return parseFloat(adjustedMult.toFixed(2));
    });
    
    return trulyFinalMultipliers;
};
// --- END Dynamic Multiplier Calculation ---


const PlinkoGame = () => {
  const { user, updateBalance, globalSettings } = useAuth();
  const [betAmount, setBetAmount] = useState<number>(1);
  const [risk, setRisk] = useState<RiskLevel>("medium");
  const [rows, setRows] = useState<number[]>([10]);
  const [numChipsToDrop, setNumChipsToDrop] = useState<number>(1); // New state for multiple chips
  const [gameState, setGameState] = useState<"betting" | "dropping" | "gameOver">("betting");
  
  // Store results for the current batch of drops
  const [batchResults, setBatchResults] = useState<{ multiplier: number; index: number }[]>([]); 
  
  const [finalMultiplier, setFinalMultiplier] = useState<number | null>(null);
  const [gameResults, setGameResults] = useState<GameResult[]>([]);
  const [chipPositions, setChipPositions] = useState<Array<{ id: number, x: number; y: number }>>([]);
  const [finalMultiplierIndex, setFinalMultiplierIndex] = useState<number | null>(null);
  const [message, setMessage] = useState<string>("Place your bet and drop the chip!");
  const [isAnimating, setIsAnimating] = useState(false);

  const boardRef = useRef<HTMLDivElement>(null);
  const animationFrameIds = useRef<Map<number, number>>(new Map());
  const chipIdCounter = useRef<number>(0);
  const currentMultipliers = getMultipliers(rows[0], risk);

  const [pegPositions, setPegPositions] = useState<Array<Array<{ x: number; y: number }>>>([]);

  // Use the fixed/refined version of peg calculation
  const calculatePegPositions = useCallback(() => {
    const numRows = rows[0];
    const boardElement = boardRef.current;
    if (!boardElement) return;

    const boardWidth = boardElement.offsetWidth;
    const boardHeight = boardElement.offsetHeight;
    
    // Vertical spacing: Divide the board height into numRows + 1 sections (for rows + bottom slots)
    const verticalSpacing = boardHeight / (numRows + 1);

    // Horizontal spacing: This is the distance between the centers of adjacent pegs/slots
    const slotWidth = boardWidth / (numRows + 1); 
    const pegToPegSpacing = slotWidth; 

    const newPegPositions: Array<Array<{ x: number; y: number }>> = [];

    for (let i = 0; i < numRows; i++) { // i is the row index (0 to numRows-1)
      const pegsInCurrentRow = i + 1;
      const rowPegs: Array<{ x: number; y: number }> = [];

      // Calculate the starting X for the first peg in the row to center the row of pegs within the board width
      // The total width of the peg line is (pegsInCurrentRow - 1) * pegToPegSpacing
      const rowStartX = (boardWidth / 2) - (pegsInCurrentRow - 1) * pegToPegSpacing / 2;

      for (let j = 0; j < pegsInCurrentRow; j++) { // j is the peg index within the row (0 to i)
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
    setChipPositions([]);
    setBatchResults([]);
    setFinalMultiplierIndex(null);
    setMessage("Place your bet and drop the chip!");
    animationFrameIds.current.forEach(id => cancelAnimationFrame(id));
    animationFrameIds.current.clear();
    setIsAnimating(false);
  }, []);

  useEffect(() => {
    if (boardRef.current) {
        calculatePegPositions();
    }
    initializeGame();
  }, [initializeGame, rows[0], risk, calculatePegPositions]);

  const handleBetAmountChange = (value: number) => {
    if (gameState === "betting" && !isAnimating) {
      setBetAmount(Math.max(1, Math.floor(value)));
    }
  };

  const handleQuickBet = (value: number) => {
    if (gameState === "betting" && !isAnimating) {
      setBetAmount(value);
    }
  };

  const handleBetAmountModifier = (modifier: "half" | "double" | "up" | "down") => {
    if (gameState !== "betting" && !isAnimating) return;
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
    setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));
  };

  // --- Core chip drop simulation function ---
  const simulateDrop = (chipId: number, dropIndex: number) => {
    const numRows = rows[0];
    const boardWidth = boardRef.current!.offsetWidth;
    const boardHeight = boardRef.current!.offsetHeight;
    const verticalSpacing = boardHeight / (numRows + 1);
    
    // 1. Determine the FINAL slot index (R - number of right bounces)
    let finalSlotIndex = 0;
    const bounceDecisions: boolean[] = [];

    for (let i = 0; i < numRows; i++) {
        const moveRight = Math.random() < 0.5;
        bounceDecisions.push(moveRight);
        if (moveRight) {
            finalSlotIndex++;
        }
    }
    
    // 2. Calculate the path points
    const pathPoints: Array<{ x: number; y: number }> = [];

    // Starting point (slightly offset for multi-drop visual)
    const initialOffsetX = (dropIndex - (numChipsToDrop - 1) / 2) * 10; // 10px spacing
    pathPoints.push({ 
        x: (boardWidth / 2) + initialOffsetX, 
        y: verticalSpacing / 2 
    }); 

    let currentRightBounces = 0;
    for (let i = 0; i < numRows; i++) {
        const moveRight = bounceDecisions[i];
        
        const pegRowIndex = i; 
        const pegIndexInRow = currentRightBounces;

        if (pegPositions[pegRowIndex] && pegPositions[pegRowIndex][pegIndexInRow]) {
            // Add the position of the peg just hit
            pathPoints.push(pegPositions[pegRowIndex][pegIndexInRow]);
        } else {
             console.error(`Error: Peg position for row ${pegRowIndex} index ${pegIndexInRow} is missing.`);
             return;
        }

        if (moveRight) {
            currentRightBounces++;
        }
    }

    // Final landing point
    const lastPegPos = pathPoints[pathPoints.length - 1];
    const finalXPos = lastPegPos.x;
    const finalYPos = boardHeight - verticalSpacing / 2;
    pathPoints.push({ x: finalXPos, y: finalYPos });
    
    let currentPathIndex = 0;
    let segmentStartTime: DOMHighResTimeStamp | null = null;
    const animationDurationPerSegment = 200; // INCREASED SPEED FOR BETTER VISUAL

    const animateChipPath = (timestamp: DOMHighResTimeStamp) => {
        if (!segmentStartTime) segmentStartTime = timestamp;
        const elapsed = timestamp - segmentStartTime;
        const segmentProgress = elapsed / animationDurationPerSegment;

        if (currentPathIndex < pathPoints.length - 1) {
            const startPoint = pathPoints[currentPathIndex];
            const endPoint = pathPoints[currentPathIndex + 1];

            if (segmentProgress < 1) {
                // Interpolate
                const interpolatedX = startPoint.x + (endPoint.x - startPoint.x) * segmentProgress;
                const interpolatedY = startPoint.y + (endPoint.y - startPoint.y) * segmentProgress;
                
                setChipPositions(prev => {
                    const index = prev.findIndex(c => c.id === chipId);
                    if (index > -1) {
                        const newPositions = [...prev];
                        newPositions[index] = { id: chipId, x: interpolatedX, y: interpolatedY };
                        return newPositions;
                    }
                    return prev;
                });
            } else {
                // Segment finished, move to next point
                currentPathIndex++;
                segmentStartTime = timestamp;
                
                setChipPositions(prev => {
                    const index = prev.findIndex(c => c.id === chipId);
                    if (index > -1) {
                        const newPositions = [...prev];
                        newPositions[index] = { id: chipId, x: endPoint.x, y: endPoint.y };
                        return newPositions;
                    }
                    return prev;
                });
            }
            
            animationFrameIds.current.set(chipId, requestAnimationFrame(animateChipPath));
        } else {
            // Animation finished, chip landed
            setChipPositions(prev => prev.filter(c => c.id !== chipId)); // Remove chip
            animationFrameIds.current.delete(chipId);

            const landedMultiplier = currentMultipliers[finalSlotIndex];
            setBatchResults(prev => [...prev, { multiplier: landedMultiplier, index: finalSlotIndex }]);
        }
    };
    
    animationFrameIds.current.set(chipId, requestAnimationFrame(animateChipPath));
  };


  const handleDrop = async () => {
    if (!user) {
        toast.error("You must be logged in to play.");
        return;
    }
    const totalBet = betAmount * numChipsToDrop;
    if (totalBet <= 0 || isNaN(totalBet)) {
        toast.error("Total bet amount must be positive.");
        return;
    }
    if (user.balance < totalBet) {
        toast.error("Insufficient funds. Total bet: " + totalBet.toLocaleString());
        return;
    }

    // Reset states for new batch
    setGameState("dropping");
    setIsAnimating(true);
    setMessage(`Dropping ${numChipsToDrop} chips...`);
    setFinalMultiplier(null);
    setFinalMultiplierIndex(null);
    setBatchResults([]);
    updateBalance(-totalBet);

    for (let i = 0; i < numChipsToDrop; i++) {
        const chipId = chipIdCounter.current++;
        // Initialize chip position for the animation
        setChipPositions(prev => [...prev, { id: chipId, x: boardRef.current!.offsetWidth / 2, y: 0 }]);
        
        simulateDrop(chipId, i);
        // Add a small delay between drops
        await new Promise(resolve => setTimeout(resolve, 300)); 
    }
  };

  // Effect to process batch results when all chips have landed
  useEffect(() => {
    if (isAnimating && batchResults.length === numChipsToDrop) {
        // All chips landed, calculate final results
        const totalWinnings = batchResults.reduce((sum, res) => {
            const landedMultiplier = res.multiplier;
            const houseEdgeFactor = 1 - (globalSettings.globalHouseEdge / 100);
            return sum + (betAmount * landedMultiplier * houseEdgeFactor);
        }, 0);

        const netWinnings = totalWinnings - (betAmount * numChipsToDrop);
        
        // Find the "most significant" result for display (e.g., highest multiplier or the first one)
        const displayResult = batchResults.reduce((max, current) => current.multiplier > max.multiplier ? current : max, batchResults[0]);

        updateBalance(totalWinnings);
        setFinalMultiplier(displayResult.multiplier);
        setFinalMultiplierIndex(displayResult.index);
        setGameState("gameOver");
        setIsAnimating(false);
        
        const messageText = `${numChipsToDrop} chips dropped. Total Winnings: ${totalWinnings.toLocaleString()} $FUN.`;
        setMessage(messageText);
        toast.success(`Batch finished! Net Winnings: ${netWinnings >= 0 ? '+' : ''}${netWinnings.toLocaleString()} $FUN.`);
        
        // Record the batch result (using average multiplier for simplicity)
        const avgMultiplier = totalWinnings / (betAmount * numChipsToDrop);
        addGameResult(avgMultiplier, totalWinnings);

        // Clear batch results for the next round
        setBatchResults([]); 
    }
  }, [batchResults, numChipsToDrop, isAnimating, betAmount, globalSettings.globalHouseEdge, updateBalance]);


  // Generate pegs for the board
  const renderPegs = () => {
    const pegDiameter = 8;
    return pegPositions.flat().map((pos, index) => (
      <div
        key={`peg-${index}`}
        className="absolute w-2 h-2 bg-gray-400 rounded-full z-10" 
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
            {message}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
          {/* Left Column: Controls and History */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Bet Amount */}
            <div className="space-y-2">
              <Label htmlFor="bet-amount" className="text-gray-300">Bet per Chip</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="bet-amount"
                  type="number"
                  value={betAmount}
                  onChange={(e) => handleBetAmountChange(parseFloat(e.target.value) || 0)}
                  min="1"
                  step="1"
                  className="text-lg text-center bg-gray-900 border-gray-600 text-white flex-grow"
                  disabled={isAnimating}
                />
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountModifier("half")} disabled={isAnimating}>/2</Button>
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountModifier("double")} disabled={isAnimating}>x2</Button>
                <div className="flex flex-col">
                  <Button variant="outline" size="xs" className="bg-gray-600 hover:bg-gray-500 text-white h-6" onClick={() => handleBetAmountModifier("up")} disabled={isAnimating}>
                    <ChevronUp className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="xs" className="bg-gray-600 hover:bg-gray-500 text-white h-6" onClick={() => handleBetAmountModifier("down")} disabled={isAnimating}>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <p className="text-sm text-gray-400">Total Bet: **{(betAmount * numChipsToDrop).toLocaleString()} $FUN**</p>
              <div className="flex gap-2 mt-2">
                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(1)} disabled={isAnimating}>1</Button>
                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(10)} disabled={isAnimating}>10</Button>
                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(100)} disabled={isAnimating}>100</Button>
                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(1000)} disabled={isAnimating}>1000</Button>
              </div>
            </div>
            
            {/* Number of Chips to Drop */}
            <div className="space-y-2">
              <Label className="text-gray-300">Number of Chips</Label>
              <div className="flex items-center gap-2">
                <Button 
                    variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" 
                    onClick={() => setNumChipsToDrop(Math.max(1, numChipsToDrop - 1))} 
                    disabled={isAnimating}
                >- 1</Button>
                <Input
                  type="number"
                  value={numChipsToDrop}
                  onChange={(e) => setNumChipsToDrop(Math.max(1, Math.min(5, parseFloat(e.target.value) || 1)))}
                  min="1"
                  max="5"
                  step="1"
                  className="text-lg text-center bg-gray-900 border-gray-600 text-white w-20"
                  disabled={isAnimating}
                />
                <Button 
                    variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" 
                    onClick={() => setNumChipsToDrop(Math.min(5, numChipsToDrop + 1))} 
                    disabled={isAnimating}
                >+ 1</Button>
                <Button 
                    variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white flex-1" 
                    onClick={() => setNumChipsToDrop(5)} 
                    disabled={isAnimating}
                >Max (5)</Button>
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
                  disabled={isAnimating}
                >
                  Low
                </Button>
                <Button
                  variant={risk === "medium" ? "default" : "outline"}
                  className={cn("flex-1", risk === "medium" ? "bg-yellow-600 hover:bg-yellow-700" : "bg-gray-600 hover:bg-gray-500 text-white")}
                  onClick={() => setRisk("medium")}
                  disabled={isAnimating}
                >
                  Medium
                </Button>
                <Button
                  variant={risk === "high" ? "default" : "outline"}
                  className={cn("flex-1", risk === "high" ? "bg-red-600 hover:bg-red-700" : "bg-gray-600 hover:bg-gray-500 text-white")}
                  onClick={() => setRisk("high")}
                  disabled={isAnimating}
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
                disabled={isAnimating}
              />
            </div>

            {/* Bet Button */}
            <Button onClick={handleDrop} className="w-full text-lg py-6 bg-green-600 hover:bg-green-700 text-white" disabled={!user || isAnimating || gameState === "dropping"}>
              {numChipsToDrop > 1 ? <Repeat2 className="mr-2 h-5 w-5" /> : <Play className="mr-2 h-5 w-5" />}
              Drop {numChipsToDrop} Chips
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

              {/* Chips */}
              {chipPositions.map(chip => (
                <div
                  key={chip.id}
                  className="absolute w-5 h-5 bg-white rounded-full shadow-lg transition-transform duration-75 ease-linear z-20"
                  style={{
                    left: chip.x,
                    top: chip.y,
                    transform: 'translate(-50%, -50%)',
                  }}
                ></div>
              ))}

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
                  {numChipsToDrop > 1 ? `Batch finished! See results in history.` : `You landed on ${finalMultiplier.toFixed(2)}x!`}
                </p>
                <p className="text-xl font-semibold text-yellow-400">
                  Total Winnings: {(gameResults[0]?.winnings + (betAmount * numChipsToDrop))?.toLocaleString() || "..."} $FUN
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