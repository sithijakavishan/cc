"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/context/AuthContext";
import { useGame } from "@/context/GameContext";
import { toast } from "sonner";
import { History, Play, ChevronUp, ChevronDown, Repeat2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Slider } from "@/components/ui/slider";
import { usePlinkoGame } from "@/hooks/usePlinkoGame";

const PlinkoGame = () => {
    const { user } = useAuth();
    const { setActiveBetGame } = useGame();
    const boardRef = useRef<HTMLDivElement>(null);

    const {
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
    } = usePlinkoGame(boardRef);

    useEffect(() => {
        if (gameState === "dropping" || chipsInPlay > 0) {
            setActiveBetGame("Plinko");
        } else {
            setActiveBetGame(null);
        }
        return () => setActiveBetGame(null);
    }, [gameState, chipsInPlay, setActiveBetGame]);

    const getMultiplierColor = (multiplier: number) => {
        if (multiplier < 0.5) return "bg-red-600";
        if (multiplier < 1) return "bg-orange-500";
        if (multiplier === 1) return "bg-yellow-500";
        if (multiplier < 5) return "bg-green-500";
        return "bg-green-700";
    };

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
                <CardContent className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 p-6 h-full">
                    <div className="space-y-6">
                        
                        <div className="space-y-2">
                            <Label htmlFor="bet-amount" className="text-gray-300">Bet per Chip ($USD)</Label>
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
                            <p className="text-sm text-gray-400">Total Bet per Click: **{(betAmount * chipsToDropNextClick).toLocaleString()} $USD**</p>
                            <div className="flex gap-2 mt-2">
                                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(1)}>1</Button>
                                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(10)}>10</Button>
                                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(100)}>100</Button>
                                <Button variant="outline" size="sm" className="flex-1 bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleQuickBet(1000)}>1000</Button>
                            </div>
                        </div>
                        
                        <div className="space-y-2">
                            <Label className="text-gray-300">Chips per Click</Label>
                            <div className="flex items-center gap-2">
                                <Button 
                                    variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" 
                                    onClick={() => { setChipsToDropNextClick(Math.max(1, chipsToDropNextClick - 1)); }} 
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
                                    onClick={() => { setChipsToDropNextClick(Math.min(5, chipsToDropNextClick + 1)); }} 
                                >+ 1</Button>
                                <Button 
                                    variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white flex-1" 
                                    onClick={() => { setChipsToDropNextClick(5); }} 
                                >Max (5)</Button>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-gray-300">Risk</Label>
                            <div className="flex gap-2">
                                <Button
                                    variant={risk === "low" ? "default" : "outline"}
                                    className={cn("flex-1", risk === "low" ? "bg-green-600 hover:bg-green-700" : "bg-gray-600 hover:bg-gray-500 text-white")}
                                    onClick={() => { setRisk("low"); }}
                                    disabled={gameState !== "betting"}
                                >
                                    Low
                                </Button>
                                <Button
                                    variant={risk === "medium" ? "default" : "outline"}
                                    className={cn("flex-1", risk === "medium" ? "bg-yellow-600 hover:bg-yellow-700" : "bg-gray-600 hover:bg-gray-500 text-white")}
                                    onClick={() => { setRisk("medium"); }}
                                    disabled={gameState !== "betting"}
                                >
                                    Medium
                                </Button>
                                <Button
                                    variant={risk === "high" ? "default" : "outline"}
                                    className={cn("flex-1", risk === "high" ? "bg-red-600 hover:bg-red-700" : "bg-gray-600 hover:bg-gray-500 text-white")}
                                    onClick={() => { setRisk("high"); }}
                                    disabled={gameState !== "betting"}
                                >
                                    High
                                </Button>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-gray-300">Rows ({rows[0]})</Label>
                            <Slider
                                min={8}
                                max={12}
                                step={1}
                                value={rows}
                                onValueChange={(value) => { setRows(value); }}
                                className="w-full"
                                disabled={gameState !== "betting"}
                            />
                        </div>

                        <Button 
                            onClick={() => { handleDrop(); }} 
                            className="w-full text-lg py-6 bg-green-600 hover:bg-green-700 text-white" 
                            disabled={!user} 
                        >
                            {chipsToDropNextClick > 1 ? <Repeat2 className="mr-2 h-5 w-5" /> : <Play className="mr-2 h-5 w-5" />}
                            Drop {chipsToDropNextClick} Chip{chipsToDropNextClick > 1 ? 's' : ''}
                        </Button>
                        {!user && <p className="text-center text-sm text-red-500">Login to play</p>}

                        <Separator className="bg-gray-600" />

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
                                                    {result.timestamp} {result.autoCompleted && <span className="text-xs text-yellow-400">(Auto-completed)</span>} - Bet: {result.betAmount.toLocaleString()} $USD, {result.risk.toUpperCase()} ({result.rows}R)
                                                </span>
                                                <span className="font-bold">
                                                    {result.winnings >= 0 ? `+${result.winnings.toLocaleString()}` : result.winnings.toLocaleString()} $USD ({result.multiplier.toFixed(2)}x)
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </ScrollArea>
                        </div>
                    </div>

                    <div className="flex flex-col items-center justify-center p-4 bg-gray-900 rounded-lg shadow-inner relative overflow-hidden flex-grow max-h-[80vh]">
                        <div ref={boardRef} className="relative w-full aspect-square flex flex-col justify-between items-center p-4">
                            {renderPegs()}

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

                            <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2 px-2 py-2 h-16">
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