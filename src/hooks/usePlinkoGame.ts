"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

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
    outcome: "win" | "lose" | "push" | "refunded"; // Added 'refunded' outcome
}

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

const LOCAL_STORAGE_KEY = "plinkoGameState";

export const usePlinkoGame = (boardRef: React.RefObject<HTMLDivElement>) => {
    const { user, updateBalance, globalSettings } = useAuth();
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
    const [lastGameBetAmount, setLastGameBetAmount] = useState<number>(0); // Track bet for current round

    const animationFrameIds = useRef<Map<number, number>>(new Map());
    const chipIdCounter = useRef<number>(0);
    const currentMultipliers = getMultipliers(rows[0], risk);

    const [pegPositions, setPegPositions] = useState<Array<Array<{ x: number; y: number }>>>([]);

    // Load state from local storage on mount
    useEffect(() => {
        try {
            const storedState = localStorage.getItem(LOCAL_STORAGE_KEY);
            if (storedState) {
                const parsedState = JSON.parse(storedState);
                setBetAmount(parsedState.betAmount || 1);
                setRisk(parsedState.risk || "medium");
                setRows(parsedState.rows || [10]);
                setChipsToDropNextClick(parsedState.chipsToDropNextClick || 1);
                setGameResults(parsedState.gameResults || []);
                // Reset active game state to 'betting'
                setGameState("betting");
                setCurrentRunResults([]);
                setFinalMultiplier(null);
                setChipPositions([]);
                setFinalMultiplierIndex(null);
                setMessage("Place your bet and drop the chip!");
                animationFrameIds.current.forEach(id => cancelAnimationFrame(id));
                animationFrameIds.current.clear();
                setChipsInPlay(0);
                setLastGameBetAmount(0); // Ensure this is reset on load
                toast.info("Plinko game state loaded. Starting a new round.");
            } else {
                initializeGame(); // If no stored state, initialize normally
            }
        } catch (error) {
            console.error("Failed to load Plinko game state from local storage:", error);
            initializeGame(); // Fallback to initial state on error
        }
    }, []);

    // Save state to local storage whenever relevant state changes
    useEffect(() => {
        const stateToSave = {
            betAmount,
            risk,
            rows,
            chipsToDropNextClick,
            gameResults,
        };
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(stateToSave));
    }, [betAmount, risk, rows, chipsToDropNextClick, gameResults]);

    const calculatePegPositions = useCallback(() => {
        const numRows = rows[0];
        const boardElement = boardRef.current;
        if (!boardElement) return;

        const boardWidth = boardElement.offsetWidth;
        const boardHeight = boardElement.offsetHeight;
        
        const multiplierSlotsHeight = 64; // h-16
        const multiplierSlotsBottomOffset = 16; // bottom-4
        const paddingBetweenPegsAndSlots = 8; // Additional buffer
        const reservedBottomSpace = multiplierSlotsHeight + multiplierSlotsBottomOffset + paddingBetweenPegsAndSlots;

        const effectiveBoardHeight = boardHeight - reservedBottomSpace;
        const verticalSpacing = effectiveBoardHeight / (numRows + 1);
        const pegToPegSpacing = boardWidth / (numRows + 1); 

        const newPegPositions: Array<Array<{ x: number; y: number }> > = [];
    
        for (let i = 0; i < numRows; i++) { 
            const pegsInCurrentRow = i + 1;
            const rowPegs: Array<{ x: number; y: number }> = [];
            const rowStartX = (boardWidth / 2) - (pegsInCurrentRow - 1) * pegToPegSpacing / 2;

            for (let j = 0; j < pegsInCurrentRow; j++) { 
                rowPegs.push({
                    x: rowStartX + j * pegToPegSpacing,
                    y: (i + 1) * verticalSpacing 
                });
            }
            newPegPositions.push(rowPegs);
        }
        setPegPositions(newPegPositions);
    }, [rows, boardRef]);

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
        setCurrentRunResults([]);
        setFinalMultiplierIndex(null);
        setMessage("Place your bet and drop the chip!");
        animationFrameIds.current.forEach(id => cancelAnimationFrame(id));
        animationFrameIds.current.clear();
        setChipsInPlay(0); 
        setLastGameBetAmount(0); // Reset last bet amount
    }, []);

    useEffect(() => {
        if (boardRef.current) {
            calculatePegPositions();
        }
        initializeGame();
    }, [initializeGame, rows[0], risk, calculatePegPositions, boardRef]);

    const handleBetAmountChange = (value: number) => {
        setBetAmount(Math.max(1, Math.floor(value)));
    };

    const handleQuickBet = (value: number) => {
        setBetAmount(value);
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
    };

    const addGameResult = (multiplier: number, totalWinnings: number, totalBet: number) => {
        const netWinnings = totalWinnings - totalBet;
        let outcome: "win" | "lose" | "push";
        if (netWinnings > 0) outcome = "win";
        else if (netWinnings < 0) outcome = "lose";
        else outcome = "push";

        const newResult: GameResult = {
            betAmount: totalBet, 
            multiplier,
            winnings: netWinnings, 
            timestamp: new Date().toLocaleTimeString(),
            risk,
            rows: rows[0],
            outcome, // Add outcome here
        };
        setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));
    };

    let lastPegHitTime = useRef(0);
    const PEG_HIT_COOLDOWN = 50;

    const simulateDrop = (chipId: number, dropIndex: number) => {
        setChipsInPlay(prev => prev + 1); 

        const numRows = rows[0];
        const boardWidth = boardRef.current!.offsetWidth;
        const boardHeight = boardRef.current!.offsetHeight;
        const verticalSpacing = boardHeight / (numRows + 1);
        const pegToPegSpacing = boardWidth / (numRows + 1); 
        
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
        
        pathPoints.push({ 
            x: (boardWidth / 2) + initialOffsetX, 
            y: verticalSpacing / 2 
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
        const multiplierSlotsHeight = 64; // h-16
        const multiplierSlotsBottomOffset = 16; // bottom-4
        const gapBetweenChipsAndSlots = 8; // Desired gap
        const finalYPos = boardHeight - multiplierSlotsBottomOffset - multiplierSlotsHeight - gapBetweenChipsAndSlots;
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
        setLastGameBetAmount(totalBet); // Set the bet amount for the current round
        setGameState("dropping");
        setMessage(`Dropped ${chipsToDrop} chips. Total bet: ${totalBet.toLocaleString()} $USD.`);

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
            
            const messageText = `All drops finished! Net Winnings: ${netWinnings >= 0 ? '+' : ''}${netWinnings.toLocaleString()} $USD.`;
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

    // Effect to handle unmounting during an active game
    useEffect(() => {
        return () => {
            // Check if the game was in an active state (not betting or game over)
            // and if a bet was placed for the current round (lastGameBetAmount > 0)
            if (gameState !== "betting" && gameState !== "gameOver" && lastGameBetAmount > 0) {
                // Refund the bet if the game was abandoned mid-round
                updateBalance(lastGameBetAmount);
                toast.info(`Your bet of ${lastGameBetAmount.toLocaleString()} $USD was refunded due to leaving the game mid-round.`);
                
                const newResult: GameResult = {
                    betAmount: lastGameBetAmount,
                    multiplier: 1, // Neutral multiplier for refunded
                    winnings: 0, // Net change is 0 after refund
                    timestamp: new Date().toLocaleTimeString(),
                    risk,
                    rows: rows[0],
                    outcome: "refunded", // New outcome type
                };
                setGameResults((prevResults) => [newResult, ...prevResults].slice(0, 10));
            }
        };
    }, [gameState, lastGameBetAmount, updateBalance, setGameResults, risk, rows]);

    return {
        betAmount,
        setBetAmount,
        risk,
        setRisk,
        rows,
        setRows,
        chipsToDropNextClick,
        setChipsToDropNextClick,
        gameState,
        currentRunResults,
        finalMultiplier,
        gameResults,
        chipPositions,
        finalMultiplierIndex,
        message,
        chipsInPlay,
        pegPositions,
        currentMultipliers,
        initializeGame,
        handleBetAmountChange,
        handleQuickBet,
        handleBetAmountModifier,
        handleDrop,
    };
};