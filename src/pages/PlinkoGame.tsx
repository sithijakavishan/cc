"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { History, Play, ChevronUp, ChevronDown, Repeat2, DollarSign } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Pre-calculate factorials for Binomial coefficient (nCk)
const factorialCache: number[] = [1];
const getFactorial = (n: number): number => {
    if (factorialCache[n]) return factorialCache[n];
    for (let i = factorialCache.length; i <= n; i++) {
        factorialCache[i] = factorialCache[i - 1] * i;
    }
    return factorialCache[i];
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
    const [activeMode, setActiveMode] = useState<"manual" | "auto">("manual");
    const [betAmount, setBetAmount] = useState<number>(1);
    const [risk, setRisk] = useState<RiskLevel>("medium");
    const [rows, setRows] = useState<number>(8); // Default to 8 rows as per image
    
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
    const currentMultipliers = getMultipliers(rows, risk);

    const [pegPositions, setPegPositions] = useState<Array<Array<{ x: number; y: number }>>>([]);

    const calculatePegPositions = useCallback(() => {
        const numRows = rows;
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
            return () => window.removeEventListener('change', handleResize); 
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
    }, []);

    useEffect(() => {
        if (boardRef.current) {
            calculatePegPositions();
        }
        initializeGame();
    }, [initializeGame, rows, risk, calculatePegPositions]);

    const handleBetAmountChange = (value: number) => {
        setBetAmount(Math.max(1, parseFloat(value.toFixed(2))));
    };

    const handleBetAmountModifier = (modifier: "half" | "double") => {
        setBetAmount(prev => {
            let newAmount = prev;
            if (modifier === "half") newAmount = Math.max(1, Math.floor(prev / 2));
            if (modifier === "double") newAmount = prev * 2;
            return parseFloat(newAmount.toFixed(2));
        });
    };

    const addGameResult = (multiplier: number, totalWinnings: number, totalBet: number) => {
        const newResult: GameResult = {
            betAmount: totalBet, 
            multiplier,
            winnings: totalWinnings - totalBet, 
            timestamp: new Date().toLocaleTimeString(),
            risk,
            rows,
        };
        setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));
    };

    let lastPegHitTime = useRef(0);
    const PEG_HIT_COOLDOWN = 50; // ms to prevent spamming the sound

    const simulateDrop = (chipId: number, dropIndex: number) => {
        setChipsInPlay(prev => prev + 1); 

        const numRows = rows;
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

        for (let i = 0; i < chipsToDrop; i++) {
            const chipId = chipIdCounter.current++;
            
            setChipPositions(prev => [...prev, { id: chipId, x: boardRef.current!.offsetWidth / 2, y: 0 }]);
            
            simulateDrop(chipId, i);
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

    const getVerticalMultiplierColor = (multiplier: number) => {
        if (multiplier < 1) return "bg-red-600";
        if (multiplier === 1) return "bg-yellow-500";
        return "bg-green-600";
    };

    return (
        <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center p-4 bg-gray-900 text-white">
            <Card className="w-full max-w-6xl bg-gray-800 border-gray-700 shadow-2xl flex flex-col h-full max-h-[calc(100vh-96px)]">
                <CardHeader className="text-center bg-gray-700 rounded-t-lg p-4">
                    <CardTitle className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-600">
                        Plinko
                    </CardTitle>
                    <CardDescription className="text-lg text-muted-foreground">
                        {message}
                    </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6 flex-grow">
                    {/* Left Column: Controls */}
                    <div className="lg:col-span-1 space-y-6 overflow-y-auto pr-2">
                        
                        {/* Manual / Auto Tabs */}
                        <div className="flex bg-gray-700 rounded-md p-1 mb-4">
                            <Button
                                variant="ghost"
                                className={cn(
                                    "flex-1 h-8 text-sm font-medium",
                                    activeMode === "manual" ? "bg-primary text-primary-foreground hover:bg-primary/90" : "text-muted-foreground hover:bg-gray-600"
                                )}
                                onClick={() => setActiveMode("manual")}
                            >
                                Manual
                            </Button>
                            <Button
                                variant="ghost"
                                className={cn(
                                    "flex-1 h-8 text-sm font-medium",
                                    activeMode === "auto" ? "bg-primary text-primary-foreground hover:bg-primary/90" : "text-muted-foreground hover:bg-gray-600"
                                )}
                                onClick={() => toast.info("Auto mode is not implemented yet!")} // Placeholder for auto mode
                            >
                                Auto
                            </Button>
                        </div>

                        {/* Bet Amount */}
                        <div className="space-y-2">
                            <Label htmlFor="bet-amount" className="text-gray-300">Bet Amount</Label>
                            <div className="flex items-center gap-2">
                                <div className="relative flex-grow">
                                    <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        id="bet-amount"
                                        type="number"
                                        value={betAmount.toFixed(2)}
                                        onChange={(e) => handleBetAmountChange(parseFloat(e.target.value) || 0)}
                                        min="1"
                                        step="0.01"
                                        className="pl-10 text-lg text-center bg-gray-900 border-gray-600 text-white"
                                        disabled={gameState !== "betting"}
                                    />
                                </div>
                                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountModifier("half")} disabled={gameState !== "betting"}>1/2</Button>
                                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountModifier("double")} disabled={gameState !== "betting"}>2x</Button>
                            </div>
                        </div>
                        
                        {/* Risk Level */}
                        <div className="space-y-2">
                            <Label className="text-gray-300">Risk</Label>
                            <Select value={risk} onValueChange={(value: RiskLevel) => setRisk(value)} disabled={gameState !== "betting"}>
                                <SelectTrigger className="w-full bg-gray-900 border-gray-600 text-white">
                                    <SelectValue placeholder="Select risk level" />
                                </SelectTrigger>
                                <SelectContent className="bg-gray-800 border-gray-700 text-white">
                                    <SelectItem value="low">Low</SelectItem>
                                    <SelectItem value="medium">Medium</SelectItem>
                                    <SelectItem value="high">High</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Rows Select */}
                        <div className="space-y-2">
                            <Label className="text-gray-300">Rows</Label>
                            <Select value={String(rows)} onValueChange={(value: string) => setRows(parseInt(value))} disabled={gameState !== "betting"}>
                                <SelectTrigger className="w-full bg-gray-900 border-gray-600 text-white">
                                    <SelectValue placeholder="Select number of rows" />
                                </SelectTrigger>
                                <SelectContent className="bg-gray-800 border-gray-700 text-white">
                                    {[8, 9, 10, 11, 12].map(numRows => (
                                        <SelectItem key={numRows} value={String(numRows)}>{numRows}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Bet Button */}
                        <Button 
                            onClick={handleDrop} 
                            className="w-full text-lg py-6 bg-green-600 hover:bg-green-700 text-white" 
                            disabled={!user || gameState !== "betting"} 
                        >
                            Bet
                        </Button>
                        {!user && <p className="text-center text-sm text-red-500">Login to play</p>}
                    </div>

                    {/* Right Column: Plinko Board */}
                    <div className="lg:col-span-2 flex flex-col items-center justify-center p-4 bg-gray-900 rounded-lg shadow-inner relative overflow-hidden h-full flex-grow">
                        <div ref={boardRef} className="relative w-full aspect-square flex flex-col justify-between items-center p-4">
                            {/* Pegs */}
                            {renderPegs()}

                            {/* Chips */}
                            {chipPositions.map(chip => (
                                <div
                                    key={chip.id}
                                    className="absolute w-5 h-5 bg-yellow-400 rounded-full shadow-lg transition-transform duration-75 ease-linear z-20"
                                    style={{
                                        left: chip.x,
                                        top: chip.y,
                                        transform: 'translate(-50%, -50%)',
                                    }}
                                ></div>
                            ))}

                            {/* Vertical Multiplier Display (Right Side) */}
                            <div className="absolute right-0 top-1/2 -translate-y-1/2 flex flex-col gap-1 p-2">
                                {currentMultipliers.map((mult, index) => (
                                    <div
                                        key={`vertical-mult-${index}`}
                                        className={cn(
                                            "w-16 text-center text-xs font-bold py-1 rounded-md",
                                            getVerticalMultiplierColor(mult),
                                            "text-white"
                                        )}
                                    >
                                        {mult.toFixed(2)}x
                                    </div>
                                )).reverse()} {/* Reverse to show highest at top */}
                            </div>

                            {/* Multiplier Slots (Bottom) */}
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