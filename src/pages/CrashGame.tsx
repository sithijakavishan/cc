"use client";

import React, { useEffect } from "react"; // Import useEffect
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { History, Play, DollarSign, RefreshCw } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay";
import { useCrashGame, MAX_TRAIL_POINTS, TRAIL_INTERVAL_MS } from "@/hooks/useCrashGame";
import { useAuth } from "@/context/AuthContext";

const CrashGame = () => {
  const { user } = useAuth();
  const {
    betAmount,
    gameState,
    currentMultiplier,
    crashPoint,
    cashedOutMultiplier,
    gameResults,
    message,
    lastGameOutcome,
    lastGamePayout,
    lastGameBetAmount,
    lastGameMessage,
    showOutcomeDisplay,
    multiplierHistory,
    autoCashOutMultiplier, // Get autoCashOutMultiplier from hook
    setBetAmount,
    startGame,
    cashOut,
    resetGame,
    setAutoCashOutMultiplier, // Get setAutoCashOutMultiplier from hook
  } = useCrashGame();

  const handleBetAmountChange = (value: number) => {
    if (gameState === "betting") {
      setBetAmount(Math.max(1, parseFloat(value.toFixed(2))));
    }
  };

  const getMultiplierColor = (multiplier: number) => {
    if (multiplier < 1.5) return "text-yellow-400";
    if (multiplier < 3) return "text-orange-400";
    if (multiplier < 10) return "text-red-400";
    return "text-purple-400";
  };

  // Helper to map multiplier to SVG Y coordinate (inverted) using a logarithmic scale
  const mapMultiplierToY = (multiplier: number) => {
    // Logarithmic scale for Y-axis to better visualize exponential growth
    // 1x -> y=90 (bottom)
    // 10x -> y=50 (mid-ish)
    // 100x -> y=10 (top)
    const logMultiplier = Math.log10(multiplier);
    const y = 90 - (logMultiplier * 40); // Adjust 40 for sensitivity
    return Math.max(5, Math.min(90, y)); // Clamp between 5 and 90
  };

  // Helper to map history index to SVG X coordinate
  const mapIndexToX = (index: number) => {
    return (index / (MAX_TRAIL_POINTS - 1)) * 90 + 5; // Map across 90% width, with 5% padding on each side
  };

  // Generate points string for polyline
  const polylinePoints = multiplierHistory.map((mult, index) => {
    const x = mapIndexToX(index);
    const y = mapMultiplierToY(mult);
    return `${x},${y}`;
  }).join(' ');

  // Generate path for the filled area
  const fillPathD = multiplierHistory.length > 0
    ? `M ${mapIndexToX(0)},${mapMultiplierToY(multiplierHistory[0])} ` + // Start at first point
      multiplierHistory.slice(1).map((mult, index) => {
        const x = mapIndexToX(index + 1);
        const y = mapMultiplierToY(mult);
        return `L ${x},${y}`;
      }).join(' ') +
      ` L ${mapIndexToX(multiplierHistory.length - 1)},90 ` + // Go down to bottom-right
      ` L ${mapIndexToX(0)},90 Z` // Go to bottom-left and close
    : "";

  // Dynamic Time Labels for X-axis
  const graphDurationSeconds = (MAX_TRAIL_POINTS * TRAIL_INTERVAL_MS) / 1000;
  const dynamicTimeLabels = [];
  const numXLabels = 4; // e.g., 0s, 0.5s, 1s, 1.5s

  let currentDisplayTime = 0;
  if (gameState === "running" && multiplierHistory.length > 0) {
    currentDisplayTime = (multiplierHistory.length - 1) * TRAIL_INTERVAL_MS / 1000;
  } else if (gameState === "crashed" || gameState === "cashed_out") {
    currentDisplayTime = (multiplierHistory.length - 1) * TRAIL_INTERVAL_MS / 1000;
  }

  const windowStartTime = Math.max(0, currentDisplayTime - graphDurationSeconds);

  for (let i = 0; i < numXLabels; i++) {
    const relativeTimeWithinWindow = (i / (numXLabels - 1)) * graphDurationSeconds;
    const absoluteTimeForLabel = windowStartTime + relativeTimeWithinWindow;
    
    dynamicTimeLabels.push({
      time: `${absoluteTimeForLabel.toFixed(1)}s`,
      x: (i / (numXLabels - 1)) * 90 + 5, // X position is fixed within the SVG viewbox
    });
  }

  // Static Multiplier Labels for Y-axis
  const multiplierLabels = [
    { mult: 1, label: "1x" },
    { mult: 2, label: "2x" },
    { mult: 5, label: "5x" },
    { mult: 10, label: "10x" },
    { mult: 20, label: "20x" },
    { mult: 50, label: "50x" },
    { mult: 100, label: "100x" },
  ];

  // Coordinates for the traveling dot and text
  const lastPointX = multiplierHistory.length > 0 ? mapIndexToX(multiplierHistory.length - 1) : 0;
  const lastPointY = multiplierHistory.length > 0 ? mapMultiplierToY(currentMultiplier) : 0;

  // NEW useEffect to log state changes for debugging
  useEffect(() => {
    console.log("CrashGame Render Effect: showOutcomeDisplay =", showOutcomeDisplay, "lastGameOutcome =", lastGameOutcome, "lastGamePayout =", lastGamePayout);
  }, [showOutcomeDisplay, lastGameOutcome, lastGamePayout]);

  return (
    <div className="min-h-[calc(100vh-64px)] flex flex-col items-center justify-center p-4 bg-gray-900 text-white">
      <Card className="w-full max-w-4xl bg-gray-800 border-gray-700 shadow-2xl">
        <CardHeader className="text-center bg-gray-700 rounded-t-lg p-4">
          <CardTitle className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-600">
            Crash
          </CardTitle>
          <CardDescription className="text-lg text-muted-foreground">
            {message}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 p-6 h-full">
          {/* Left Column: Controls and History */}
          <div className="space-y-6">
            {/* Bet Amount */}
            <div className="space-y-2">
              <Label htmlFor="bet-amount" className="text-gray-300">Bet Amount</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="bet-amount"
                  type="number"
                  value={betAmount.toFixed(2)}
                  onChange={(e) => handleBetAmountChange(parseFloat(e.target.value) || 0)}
                  min="1"
                  step="0.01"
                  className="text-lg text-center bg-gray-900 border-gray-600 text-white flex-grow"
                  disabled={gameState !== "betting"}
                />
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountChange(Math.max(1, Math.floor(betAmount / 2)))} disabled={gameState !== "betting"}>1/2</Button>
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => handleBetAmountChange(betAmount * 2)} disabled={gameState !== "betting"}>2x</Button>
                <Button variant="outline" size="sm" className="bg-gray-600 hover:bg-gray-500 text-white" onClick={() => user && handleBetAmountChange(user.balance)} disabled={gameState !== "betting" || !user}>Max</Button>
              </div>
            </div>

            {/* Auto Cash Out Multiplier */}
            <div className="space-y-2">
              <Label htmlFor="auto-cash-out-multiplier" className="text-gray-300">Auto Cash Out Multiplier</Label>
              <Input
                id="auto-cash-out-multiplier"
                type="number"
                value={autoCashOutMultiplier > 0 ? autoCashOutMultiplier.toFixed(2) : ""}
                onChange={(e) => {
                  const value = parseFloat(e.target.value);
                  // Set to 0 if NaN, <= 1, or empty string
                  setAutoCashOutMultiplier(isNaN(value) || value <= 1 ? 0 : value);
                }}
                min="1.01"
                step="0.01"
                placeholder="e.g., 2.00 (0 to disable)"
                className="text-lg text-center bg-gray-900 border-gray-600 text-white flex-grow"
                disabled={gameState !== "betting"}
              />
              <p className="text-sm text-muted-foreground">Set a multiplier to automatically cash out. Set to 0 to disable.</p>
            </div>

            {/* Game Buttons */}
            {gameState === "betting" && (
              <Button onClick={startGame} className="w-full text-lg py-6 bg-blue-600 hover:bg-blue-700 text-white" disabled={!user}>
                <Play className="mr-2 h-5 w-5" /> Start Game
              </Button>
            )}
            {gameState === "running" && (
              <Button onClick={() => cashOut()} className="w-full text-lg py-6 bg-green-600 hover:bg-green-700 text-white">
                <DollarSign className="mr-2 h-5 w-5" /> Cash Out ({currentMultiplier.toFixed(2)}x)
              </Button>
            )}
            {(gameState === "crashed" || gameState === "cashed_out") && (
              <Button onClick={resetGame} className="w-full text-lg py-6 bg-purple-600 hover:bg-purple-700 text-white">
                <RefreshCw className="mr-2 h-5 w-5" /> Play Again
              </Button>
            )}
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
                          result.outcome === "cashed_out"
                            ? "text-green-500"
                            : "text-red-500"
                        }`}
                      >
                        <span>
                          {result.timestamp} - Bet: {result.betAmount.toLocaleString()} $FUN
                        </span>
                        <span className="font-bold">
                          {result.outcome === "cashed_out"
                            ? `Cashed Out @ ${result.cashOutMultiplier?.toFixed(2)}x (${result.payout >= 0 ? '+' : ''}${result.payout.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`
                            : `Crashed @ ${result.crashPoint.toFixed(2)}x (${result.payout.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})`} $FUN
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>
          </div>

          {/* Right Column: Game Display (Graph) */}
          <div className="flex flex-col items-center justify-center p-4 bg-gray-900 rounded-lg shadow-inner relative overflow-hidden flex-grow">
            {/* Starfield Background */}
            <div className="absolute inset-0 z-0 overflow-hidden">
              {/* Small stars */}
              <div className="absolute inset-0 animate-pulse-slow" style={{
                boxShadow: `
                  10px 10px 0 0 rgba(255,255,255,0.8),
                  50px 80px 0 0 rgba(255,255,255,0.8),
                  120px 30px 0 0 rgba(255,255,255,0.8),
                  180px 90px 0 0 rgba(255,255,255,0.8),
                  250px 50px 0 0 rgba(255,255,255,0.8),
                  300px 10px 0 0 rgba(255,255,255,0.8),
                  350px 70px 0 0 rgba(255,255,255,0.8),
                  400px 20px 0 0 rgba(255,255,255,0.8),
                  450px 80px 0 0 rgba(255,255,255,0.8),
                  500px 40px 0 0 rgba(255,255,255,0.8),
                  550px 100px 0 0 rgba(255,255,255,0.8),
                  600px 60px 0 0 rgba(255,255,255,0.8),
                  650px 10px 0 0 rgba(255,255,255,0.8),
                  700px 70px 0 0 rgba(255,255,255,0.8),
                  750px 30px 0 0 rgba(255,255,255,0.8),
                  800px 90px 0 0 rgba(255,255,255,0.8),
                  850px 50px 0 0 rgba(255,255,255,0.8),
                  900px 10px 0 0 rgba(255,255,255,0.8),
                  950px 70px 0 0 rgba(255,255,255,0.8),
                  1000px 30px 0 0 rgba(255,255,255,0.8)
                `,
                width: '1px', height: '1px', borderRadius: '50%',
                animation: 'twinkle 10s infinite alternate'
              }}></div>
              {/* Medium stars */}
              <div className="absolute inset-0 animate-pulse-medium" style={{
                boxShadow: `
                  20px 20px 0 0 rgba(255,255,255,0.6),
                  70px 10px 0 0 rgba(255,255,255,0.6),
                  150px 60px 0 0 rgba(255,255,255,0.6),
                  220px 20px 0 0 rgba(255,255,255,0.6),
                  280px 80px 0 0 rgba(255,255,255,0.6),
                  330px 30px 0 0 rgba(255,255,255,0.6),
                  380px 90px 0 0 rgba(255,255,255,0.6),
                  430px 40px 0 0 rgba(255,255,255,0.6),
                  480px 10px 0 0 rgba(255,255,255,0.6),
                  530px 70px 0 0 rgba(255,255,255,0.6),
                  580px 30px 0 0 rgba(255,255,255,0.6),
                  630px 90px 0 0 rgba(255,255,255,0.6),
                  680px 50px 0 0 rgba(255,255,255,0.6),
                  730px 10px 0 0 rgba(255,255,255,0.6),
                  780px 70px 0 0 rgba(255,255,255,0.6),
                  830px 30px 0 0 rgba(255,255,255,0.6),
                  880px 90px 0 0 rgba(255,255,255,0.6),
                  930px 50px 0 0 rgba(255,255,255,0.6),
                  980px 10px 0 0 rgba(255,255,255,0.6)
                `,
                width: '2px', height: '2px', borderRadius: '50%',
                animation: 'twinkle 15s infinite alternate'
              }}></div>
              {/* Large stars */}
              <div className="absolute inset-0 animate-pulse-fast" style={{
                boxShadow: `
                  30px 30px 0 0 rgba(255,255,255,0.4),
                  80px 50px 0 0 rgba(255,255,255,0.4),
                  170px 10px 0 0 rgba(255,255,255,0.4),
                  240px 70px 0 0 rgba(255,255,255,0.4),
                  310px 20px 0 0 rgba(255,255,255,0.4),
                  360px 80px 0 0 rgba(255,255,255,0.4),
                  410px 40px 0 0 rgba(255,255,255,0.4),
                  460px 100px 0 0 rgba(255,255,255,0.4),
                  510px 60px 0 0 rgba(255,255,255,0.4),
                  560px 20px 0 0 rgba(255,255,255,0.4),
                  610px 80px 0 0 rgba(255,255,255,0.4),
                  660px 40px 0 0 rgba(255,255,255,0.4),
                  710px 100px 0 0 rgba(255,255,255,0.4),
                  760px 60px 0 0 rgba(255,255,255,0.4),
                  810px 20px 0 0 rgba(255,255,255,0.4),
                  860px 80px 0 0 rgba(255,255,255,0.4),
                  910px 40px 0 0 rgba(255,255,255,0.4),
                  960px 100px 0 0 rgba(255,255,255,0.4)
                `,
                width: '3px', height: '3px', borderRadius: '50%',
                animation: 'twinkle 20s infinite alternate'
              }}></div>
            </div>

            <div className="relative w-full aspect-square flex items-center justify-center z-10"> {/* Increased z-index for graph elements */}
              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="graphGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="rgba(74, 222, 128, 0.8)" /> {/* Green, opaque */}
                    <stop offset="100%" stopColor="rgba(74, 222, 128, 0)" /> {/* Green, transparent */}
                  </linearGradient>
                </defs>

                {/* Y-axis labels */}
                {multiplierLabels.map((label, index) => (
                  <React.Fragment key={`y-axis-${index}`}>
                    <text
                      x="3" // Position near the left edge
                      y={mapMultiplierToY(label.mult)}
                      fill="rgb(156, 163, 175)" // Tailwind gray-400
                      fontSize="3"
                      textAnchor="end" // Align to the right of the x=3 position
                      alignmentBaseline="middle"
                    >
                      {label.label}
                    </text>
                  </React.Fragment>
                ))}

                {/* Filled area below the line */}
                {multiplierHistory.length > 0 && (
                  <path d={fillPathD} fill="url(#graphGradient)" />
                )}

                {/* Graph line */}
                {multiplierHistory.length > 0 && (
                  <polyline
                    fill="none"
                    stroke="rgb(74, 222, 128)" // Tailwind green-500
                    strokeWidth="2"
                    points={polylinePoints}
                  />
                )}

                {/* Time Axis Labels */}
                {dynamicTimeLabels.map((label, index) => (
                  <text
                    key={`x-axis-label-${index}`}
                    x={label.x}
                    y="95" // Position near the bottom
                    fill="rgb(156, 163, 175)" // Tailwind gray-400
                    fontSize="3"
                    textAnchor="middle"
                  >
                    {label.time}
                  </text>
                ))}
              </svg>

              {/* Casino chip as an absolutely positioned div */}
              {multiplierHistory.length > 0 && gameState === "running" && (
                <div
                  className="absolute z-10 w-5 h-5 bg-white rounded-full shadow-lg border border-gray-300"
                  style={{
                    left: `${lastPointX}%`, // Use % for positioning within viewBox
                    top: `${lastPointY}%`,
                    transform: 'translate(-50%, -50%)', // Center the chip
                  }}
                >
                  {/* Optional: Add a small icon or text inside the chip */}
                </div>
              )}

              {/* Current Multiplier Display (central, larger) */}
              <div className="absolute text-center z-20" style={{ top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }}>
                <p className="text-6xl font-extrabold leading-none">
                  <span className={cn(
                    "transition-colors duration-200",
                    gameState === "running" && getMultiplierColor(currentMultiplier),
                    gameState === "crashed" && "text-red-500",
                    gameState === "cashed_out" && "text-green-500"
                  )}>
                    {currentMultiplier.toFixed(2)}
                  </span>
                  <span className="text-gray-400">x</span>
                </p>
                {gameState === "cashed_out" && cashedOutMultiplier && (
                  <p className="text-xl font-semibold text-green-400 mt-2">
                    Cashed out at {cashedOutMultiplier.toFixed(2)}x!
                  </p>
                )}
                {gameState === "crashed" && crashPoint > 0 && (
                  <p className="text-xl font-semibold text-red-400 mt-2">
                    Crashed at {crashPoint.toFixed(2)}x!
                  </p>
                )}
              </div>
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
          onPlayAgain={resetGame}
        />
      )}
    </div>
  );
};

export default CrashGame;