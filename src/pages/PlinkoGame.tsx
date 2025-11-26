"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { History, Play, ChevronUp, ChevronDown, Repeat2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
// Removed: import { useSound } from "@/context/SoundContext"; 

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

// Multiplier Calculation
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


const PlinkoGame = () => {
    const { user, updateBalance, globalSettings } = useAuth();
    // Removed: const { play } = useSound(); 
    const [betAmount, setBetAmount] = useState<number>(1);
    const [risk, setRisk] = useState<RiskLevel>("medium");
    const [rows, setRows] = useState<number[]>([10]);
    
    const [chipsToDropNextClick, setChipsToDropNextClick] = useState<number>(1); 

    const [gameState, setGameState] = useState<"betting" | "dropping" | "gameOver">("betting");
    
    const [currentRunResults, setCurrentRunResults] = useState<{ multiplier: number; index: number; bet: number }[]>([]); 
    
    const [finalMultiplier, setFinalMultiplier] = useState<number | null>(null);
    const [gameResults, setGameResults] = useState<GameResult[]>([]);
    const [chipPositions, setChipPositions] = useState<Array<{ id: number, x: number; y: number }>>([]);
    const [finalMultiplierIndex, setFinalMultiplierIndex] = useState<number | null>(null);
    const [message, setMessage] = useState<string>("Place your bet and drop the chip!");
    
    const [chipsInPlay, setChipsInPlay] = useState<number>(0); 

    const boardRef = useRef<HTMLDivElement>(null);
    const animationFrameIds = useRef<Map<number, number>>(new Map());
    const chipIdCounter = useRef<number>(0);
    const currentMultipliers = getMultipliers(rows[0], risk);

    const [pegPositions, setPegPositions] = useState<Array<Array<{ x: number; y: number }>>>([]);

    const calculatePegPositions = useCallback(() => {
        const numRows = rows[0];
        const boardElement = boardRef.current;
        if (!boardElement) return;

        const boardWidth = boardElement.offsetWidth;
        const boardHeight = boardElement.offsetHeight;
        
        // Define padding for the peg area within the board
        const topPadding = 40; // Space from the top edge of the board
        const bottomPadding = 60; // Space from the bottom edge (to account for multipliers)
        const effectiveHeight = boardHeight - topPadding - bottomPadding;

        // Calculate vertical spacing for pegs
        // Distribute numRows rows of pegs evenly within the effective height
        const verticalSpacing = effectiveHeight / (numRows - 1); // Spacing between rows of pegs

        const pegToPegSpacing = boardWidth / (numRows + 1); // Horizontal spacing remains similar

        const newPegPositions: Array<Array<{ x: number; y: number }> > = [];
    
        for (let i = 0; i < numRows; i++) { 
            const pegsInCurrentRow = i + 1;
            const rowPegs: Array<{ x: number; y: number }> = [];
            const rowStartX = (boardWidth / 2) - (pegsInCurrentRow - 1) * pegToPegSpacing / 2;

            for (let j = 0; j < pegsInCurrentRow; j++) { 
                rowPegs.push({
                    x: rowStartX + j * pegToPegSpacing,
                    y: topPadding + i * verticalSpacing // Start from topPadding, then add row spacing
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
            return () => window.removeEventListener('change', handleResize); // Changed 'resize' to 'change' for consistency
        }
    }, [calculatePegPositions, boardRef.current]);


    const initializeGame = useCallback(() => {
        setGameState("betting");
        setFinalMultiplier(null);
        setChipPositions([]);
        setCurrentRunResults([]);
        setFinalMultiplierIndex(null);
        setMessage("Place your bet and drop the chip!");
        animationFrameIds.current.forEach(id => cancelAnimationFrame(id));
        animationFrameIds.current.clear();
        setChipsInPlay(0); 
        // Removed: play("shuffle"); // Play sound for initializing/resetting game
    }, []);

    useEffect(() => {
        if (boardRef.current) {
            calculatePegPositions();
        }
        initializeGame();
    }, [initializeGame, rows[0], risk, calculatePegPositions]);

    const handleBetAmountChange = (value: number) => {
        setBetAmount(Math.max(1, Math.floor(value)));
    };

    const handleQuickBet = (value: number) => {
        setBetAmount(value);
        // Removed: play("ui_click"); // Play sound on quick bet
    };

    const handleBetAmountModifier = (modifier: "half" | "double" | "up" | "down") => {
        setBetAmount(prev => {
            let newAmount = prev;
            if (modifier === "half") newAmount = Math.max(1, Math.floor(prev / 2));
            if (modifier === "double") newAmount = prev * 2;
            if (modifier === "up") newAmount = prev + 1;
            if (modifier === "down") newAmount = Math.max(1, prev - 1);
            return newAmount;
        });
        // Removed: play("ui_click"); // Play sound on bet amount modification
    };

    const addGameResult = (multiplier: number, totalWinnings: number, totalBet: number) => {
        const newResult: GameResult = {
            betAmount: totalBet, 
            multiplier,
            winnings: totalWinnings - totalBet, 
            timestamp: new Date().toLocaleTimeString(),
            risk,
            rows: rows[0],
        };
        setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));
    };

    let lastPegHitTime = useRef(0);
    const PEG_HIT_COOLDOWN = 50; // ms to prevent spamming the sound

    const simulateDrop = (chipId: number, dropIndex: number) => {
        setChipsInPlay(prev => prev + 1); 

        const numRows = rows[0];
        const boardWidth = boardRef.current!.offsetWidth;
        const boardHeight = boardRef.current!.offsetHeight;
        
        // Use the same padding values as in calculatePegPositions for consistency
        const topPadding = 40;
        const bottomPadding = 60;
        const effectiveHeight = boardHeight - topPadding - bottomPadding;
        const verticalSpacing = effectiveHeight / (numRows - 1); 

        let finalSlotIndex = 0;
        const bounceDecisions: boolean[] = [];

        for (let i = 0; i < numRows; i++) {
            const moveRight = Math.random() < 0.5;
            bounceDecisions.push(moveRight);
            if (moveRight) {
                finalSlotIndex++;
            }
        }
        
        const pathPoints: Array<{ x: number; y: number }> = [];

        const chipsDroppedSinceStart = chipIdCounter.current; 
        const initialOffsetX = (chipsDroppedSinceStart % 10 - 5) * 5; 
        
        // Initial chip drop position, adjusted by topPadding
        pathPoints.push({ 
            x: (boardWidth / 2) + initialOffsetX, 
            y: topPadding / 2 
        }); 

        let currentRightBounces = 0;
        for (let i = 0; i < numRows; i++) {
            const moveRight = bounceDecisions[i];
            
            const pegRowIndex = i; 
            const pegIndexInRow = currentRightBounces;
            const currentPegPos = pegPositions[pegRowIndex]?.[pegIndexInRow];

            if (!currentPegPos) {
                 return;
            }

            pathPoints.push(currentPegPos);

            const pegToPegSpacing = boardWidth / (numRows + 1); // Recalculate for consistency
            const bounceShift = moveRight ? pegToPegSpacing / 2.5 : -pegToPegSpacing / 2.5; 
            
            pathPoints.push({
                x: currentPegPos.x + bounceShift,
                y: currentPegPos.y + verticalSpacing / 3 
            });

            if (moveRight) {
                currentRightBounces++;
            }
        }

        const lastPoint = pathPoints[pathPoints.length - 1];
        // Final chip landing position, adjusted by bottomPadding
        const finalYPos = boardHeight - bottomPadding / 2; 
        pathPoints.push({ x: lastPoint.x, y: finalYPos });
        
        let currentPathIndex = 0;
        let segmentStartTime: DOMHighResTimeStamp | null = null;
        const animationDurationPerSegment = 200; 

        const animateChipPath = (timestamp: DOMHighResTimeStamp) => {
            if (!segmentStartTime) segmentStartTime = timestamp;
            const elapsed = timestamp - segmentStartTime;
            const segmentProgress = elapsed / animationDurationPerSegment;
            const isAtPeg = currentPathIndex % 2 === 1;

            if (currentPathIndex < pathPoints.length - 1) {
                const startPoint = pathPoints[currentPathIndex];
                const endPoint = pathPoints[currentPathIndex + 1];

                if (segmentProgress < 1) {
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
                    // Check if we just hit a peg (end of a segment)
                    if (isAtPeg) {
                        const now = performance.now();
                        if (now - lastPegHitTime.current > PEG_HIT_COOLDOWN) {
                             // Removed: play("peg_hit"); // Play sound when chip hits a peg
                             lastPegHitTime.current = now;
                        }
                    }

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
                setChipPositions(prev => prev.filter(c => c.id !== chipId)); 
                animationFrameIds.current.delete(chipId);

                const landedMultiplier = currentMultipliers[finalSlotIndex];
                // Removed: play("slot_land"); // Play sound when chip lands in a slot
                
                setCurrentRunResults(prev => [...prev, { multiplier: landedMultiplier, index: finalSlotIndex, bet: betAmount }]);
                
                setChipsInPlay(prev => prev - 1);
            }
        };
        
        animationFrameIds.current.set(chipId, requestAnimationFrame(animateChipPath));
    };


    const handleDrop = async () => {
        if (!user) {
            toast.error("You must be logged in to play.");
            return;
        }
        const chipsToDrop = chipsToDropNextClick;
        const totalBet = betAmount * chipsToDrop;

        if (totalBet <= 0 || isNaN(totalBet)) {
            toast.error("Total bet amount must be positive.");
            return;
        }
        if (user.balance < totalBet) {
            toast.error("Insufficient funds. Total bet: " + totalBet.toLocaleString());
            return;
        }

        updateBalance(-totalBet);
        setGameState("dropping");
        setMessage(`Dropped ${chipsToDrop} chips. Total bet: ${totalBet.toLocaleString()} $FUN.`);
        // Removed: play("start_drop"); // Play sound for dropping the chip(s)

        for (let i = 0; i < chipsToDrop; i++) {
            const chipId = chipIdCounter.current++;
            
            setChipPositions(prev => [...prev, { id: chipId, x: boardRef.current!.offsetWidth / 2, y: 0 }]);
            
            simulateDrop(chipId, i);
            // Optional: You can play a very subtle chip drop sound for each chip, but 'start_drop' is often enough.
            // Removed: play("chipDrop"); 
            await new Promise(resolve => setTimeout(resolve, 100)); 
        }
    };

    useEffect(() => {
        if (chipsInPlay === 0 && currentRunResults.length > 0) {
            
            const totalWinnings = currentRunResults.reduce((sum, res) => {
                return sum + (res.bet * res.multiplier);
            }, 0); 
            
            const totalBetMade = currentRunResults.reduce((sum, res) => sum + res.bet, 0);

            const netWinnings = totalWinnings - totalBetMade;
            
            const displayResult = currentRunResults.reduce((max, current) => current.multiplier > max.multiplier ? current : max, currentRunResults[0]);

            updateBalance(totalWinnings);
            setFinalMultiplier(displayResult.multiplier);
            setFinalMultiplierIndex(displayResult.index);
            setGameState("gameOver");
            
            const messageText = `All drops finished! Net Winnings: ${netWinnings >= 0 ? '+' : ''}${netWinnings.toLocaleString()} $FUN.`;
            setMessage(messageText);
            toast.success(messageText);
            
            // Removed: if (netWinnings > 0) {
            // Removed:      play("win_jingle"); // Play win sound for positive net winnings
            // Removed: } else if (netWinnings < 0) {
            // Removed:      play("lose_sound"); // Play lose sound for negative net winnings
            // Removed: } else {
            // Removed:      play("stand_sound"); // Neutral sound for break-even
            // Removed: }

            const avgMultiplier = totalWinnings / totalBetMade;
            addGameResult(avgMultiplier, totalWinnings, totalBetMade);

            setCurrentRunResults([]); 
        }
        
        if (chipsInPlay > 0) {
            setGameState("dropping");
            setMessage(`**${chipsInPlay} chips** currently in play. Next drop: ${chipsToDropNextClick} chip${chipsToDropNextClick > 1 ? 's' : ''}.`);
        } else if (currentRunResults.length === 0) {
            setGameState("betting");
            setMessage("Place your bet and drop the chip!");
        }
    }, [chipsInPlay, currentRunResults, betAmount, updateBalance, chipsToDropNextClick]);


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
        if (multiplier < 0.5) return "bg-red-600";
        if (multiplier < 1) return "bg-orange-500";
        if (multiplier === 1) return "bg-yellow-500";
        if (multiplier < 5) return "bg-green-500";
        return "bg-green-700";
    };

    return (
        <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center p-4 bg-gray-900 text-white">
            <Card className="w-full max-w-4xl bg-gray-800 border-gray-700 shadow-2xl">
                <CardHeader className="text-center bg-gray-700 rounded-t-lg p-4">
                    <CardTitle className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
                        Plinko
                    </CardTitle>
                    <CardDescription className="text-lg text-muted-foreground">
                        {message}
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 lg:grid-cols-2 gap-6 p-6">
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
                                />
                                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountModifier("half")}>/2</Button>
                                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountModifier("double")}>x2</Button>
                                <div className="flex flex-col">
                                    <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white h-6" onClick={() => handleBetAmountModifier("up")}>
                                        <ChevronUp className="h-4 w-4" />
                                    </Button>
                                    <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white h-6" onClick={() => handleBetAmountModifier("down")}>
                                        <ChevronDown className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                            <p className="text-sm text-gray-400">Total Bet per Click: **{(betAmount * chipsToDropNextClick).toLocaleString()} $FUN**</p>
                            <div className="flex gap-2 mt-2">
                                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(1)}>1</Button>
                                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(10)}>10</Button>
                                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(100)}>100</Button>
                                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(1000)}>1000</Button>
                            </div>
                        </div>
                        
                        {/* Number of Chips to Drop per Click */}
                        <div className="space-y-2">
                            <Label className="text-gray-300">Chips per Click</Label>
                            <div className="flex items-center gap-2">
                                <Button 
                                    variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" 
                                    onClick={() => { setChipsToDropNextClick(Math.max(1, chipsToDropNextClick - 1)); /* Removed: play("ui_click"); */ }} 
                                >- 1</Button>
                                <Input
                                    type="number"
                                    value={chipsToDropNextClick}
                                    onChange={(e) => setChipsToDropNextClick(Math.max(1, Math.min(5, parseFloat(e.target.value) || 1)))}
                                    min="1"
                                    max="5"
                                    step="1"
                                    className="text-lg text-center bg-gray-900 border-gray-600 text-white w-20"
                                />
                                <Button 
                                    variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" 
                                    onClick={() => { setChipsToDropNextClick(Math.min(5, chipsToDropNextClick + 1)); /* Removed: play("ui_click"); */ }} 
                                >+ 1</Button>
                                <Button 
                                    variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white flex-1" 
                                    onClick={() => { setChipsToDropNextClick(5); /* Removed: play("ui_click"); */ }} 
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
                                    onClick={() => { setRisk("low"); /* Removed: play("ui_click"); */ }}
                                >
                                    Low
                                </Button>
                                <Button
                                    variant={risk === "medium" ? "default" : "outline"}
                                    className={cn("flex-1", risk === "medium" ? "bg-yellow-600 hover:bg-yellow-700" : "bg-gray-600 hover:bg-gray-500 text-white")}
                                    onClick={() => { setRisk("medium"); /* Removed: play("ui_click"); */ }}
                                >
                                    Medium
                                </Button>
                                <Button
                                    variant={risk === "high" ? "default" : "outline"}
                                    className={cn("flex-1", risk === "high" ? "bg-red-600 hover:bg-red-700" : "bg-gray-600 hover:bg-gray-500 text-white")}
                                    onClick={() => { setRisk("high"); /* Removed: play("ui_click"); */ }}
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
                                max={12} // CAPPED AT 12 ROWS
                                step={1}
                                value={rows}
                                onValueChange={(value) => { setRows(value); /* Removed: play("ui_click"); */ }}
                                className="w-full"
                            />
                        </div>

                        {/* Bet Button */}
                        <Button 
                            onClick={() => { handleDrop(); /* Removed: play("ui_click"); */ }} 
                            className="w-full text-lg py-6 bg-green-600 hover:bg-green-700 text-white" 
                            disabled={!user} 
                        >
                            {chipsToDropNextClick > 1 ? <Repeat2 className="mr-2 h-5 w-5" /> : <Play className="mr-2 h-5 w-5" />}
                            Drop {chipsToDropNextClick} Chip{chipsToDropNextClick > 1 ? 's' : ''}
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
                    <div className="lg:col-span-1 flex flex-col items-center justify-center p-4 bg-gray-900 rounded-lg shadow-inner relative overflow-hidden">
                        <div ref={boardRef} className="relative w-full aspect-square flex flex-col justify-between items-center p-4">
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
                                            finalMultiplierIndex === index && gameState === "gameOver" && currentRunResults.length === 0 && "ring-4 ring-white ring-offset-2 ring-offset-gray-900",
                                            "text-white"
                                        )}
                                    >
                                        {mult.toFixed(2)}x
                                    </div>
                                ))}
                            </div>
                        </div>
                        {gameState === "gameOver" && currentRunResults.length === 0 && finalMultiplier !== null && (
                            <div className="mt-4 text-center">
                                <p className="text-2xl font-bold text-green-500">
                                    Run finished. Average Multiplier: {finalMultiplier.toFixed(2)}x
                                </p>
                                <p className="text-xl font-semibold text-yellow-400">
                                    Check recent games for details.
                                </p>
                            </div>
                        )}
                        {chipsInPlay > 0 && (
                            <div className="mt-4 text-center">
                                <p className="text-2xl font-bold text-purple-400">
                                    {chipsInPlay} Chips Falling...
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