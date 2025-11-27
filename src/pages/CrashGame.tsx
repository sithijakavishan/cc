"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { History, Play, DollarSign, RefreshCw } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import GameOutcomeDisplay from "@/components/GameOutcomeDisplay";
import { useCrashGame, MAX_TRAIL_POINTS, TRAIL_INTERVAL_MS } from "@/hooks/useCrashGame"; // Import constants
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
    setBetAmount,
    startGame,
    cashOut,
    resetGame,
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

  // Helper to map multiplier to SVG Y coordinate (inverted, logarithmic scale)
  // Assuming SVG height is 100, 1x is at y=90, 1000x is at y=10
  const mapMultiplierToY = (multiplier: number) => {
    const baseLineY = 90; // Y position for 1x multiplier
    const topLineY = 10; // Y position for max displayed multiplier (e.g., 1000x)
    const logMaxMultiplier = Math.log10(1000); // Max multiplier to display on log scale
    const logMultiplier = Math.log10(Math.max(1, multiplier)); // Ensure multiplier is at least 1 for log

    // Linear interpolation on a logarithmic scale
    const y = baseLineY - ((logMultiplier / logMaxMultiplier) * (baseLineY - topLineY));
    return Math.max(topLineY, Math.min(baseLineY, y)); // Cap within SVG bounds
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
      ` L ${mapIndexToX(multiplierHistory.length - 1)},${mapMultiplierToY(1)} ` + // Go down to bottom-right (1x line)
      ` L ${mapIndexToX(0)},${mapMultiplierToY(1)} Z` // Go to bottom-left (1x line) and close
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

  // Static Multiplier Labels for Y-axis (logarithmic scale)
  const multiplierLabels = [
    { mult: 1, label: "1x" },
    { mult: 10, label: "10x" },
    { mult: 100, label: "100x" },
    { mult: 1000, label: "1000x" },
  ];

  // Coordinates for the traveling dot and text
  const lastPointX = multiplierHistory.length > 0 ? mapIndexToX(multiplierHistory.length - 1) : 0;
  const lastPointY = multiplierHistory.length > 0 ? mapMultiplierToY(currentMultiplier) : 0;

  // Dynamic colors for graph elements
  const graphLineColor = gameState === "crashed" ? "rgb(239, 68, 68)" : "rgb(74, 222, 128)"; // Red-500 or Green-500
  const graphGradientId = gameState === "crashed" ? "crashedGraphGradient" : "runningGraphGradient";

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

            {/* Game Buttons */}
            {gameState === "betting" && (
              <Button onClick={startGame} className="w-full text-lg py-6 bg-blue-600 hover:bg-blue-700 text-white" disabled={!user}>
                <Play className="mr-2 h-5 w-5" /> Start Game
              </Button>
            )}
            {gameState === "running" && (
              <Button onClick={cashOut} className="w-full text-lg py-6 bg-green-600 hover:bg-green-700 text-white">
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
                            ? `Cashed Out @ ${result.cashOutMultiplier?.toFixed(2)}x (+${(result.payout - result.betAmount).toLocaleString()})`
                            : `Crashed @ ${result.crashPoint.toFixed(2)}x (-${result.betAmount.toLocaleString()})`} $FUN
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
            <div className="relative w-full aspect-square flex items-center justify-center">
              <svg className="absolute inset-0 w-full h-full z-0" viewBox="0 0 100 100" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="runningGraphGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="rgba(74, 222, 128, 0.8)" /> {/* Green, opaque */}
                    <stop offset="100%" stopColor="rgba(74, 222, 128, 0)" /> {/* Green, transparent */}
                  </linearGradient>
                  <linearGradient id="crashedGraphGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="rgba(239, 68, 68, 0.8)" /> {/* Red, opaque */}
                    <stop offset="100%" stopColor="rgba(239, 68, 68, 0)" /> {/* Red, transparent */}
                  </linearGradient>
                </defs>

                {/* Y-axis grid lines and labels */}
                {multiplierLabels.map((label, index) => (
                  <React.Fragment key={`y-axis-${index}`}>
                    <line
                      x1="5"
                      y1={mapMultiplierToY(label.mult)}
                      x2="95"
                      y2={mapMultiplierToY(label.mult)}
                      stroke="rgba(156, 163, 175, 0.2)" // Tailwind gray-400 with opacity
                      strokeDasharray="1,1"
                    />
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

                {/* X-axis grid lines */}
                {dynamicTimeLabels.map((label, index) => (
                  <line
                    key={`x-axis-grid-${index}`}
                    x1={label.x}
                    y1="10" // Start from top of graph area
                    x2={label.x}
                    y2="90" // End at bottom of graph area
                    stroke="rgba(156, 163, 175, 0.2)" // Tailwind gray-400 with opacity
                    strokeDasharray="1,1"
                  />
                ))}

                {/* Filled area below the line */}
                {multiplierHistory.length > 0 && (
                  <path d={fillPathD} fill={`url(#${graphGradientId})`} />
                )}

                {/* Graph line */}
                {multiplierHistory.length > 0 && (
                  <polyline
                    fill="none"
                    stroke={graphLineColor}
                    strokeWidth="2"
                    points={polylinePoints}
                  />
                )}

                {/* Traveling dot and multiplier text */}
                {multiplierHistory.length > 0 && gameState === "running" && (
                  <>
                    <circle
                      cx={lastPointX}
                      cy={lastPointY}
                      r="2"
                      fill={graphLineColor}
                    />
                    <text
                      x={lastPointX + 3} // Offset slightly to the right
                      y={lastPointY - 3} // Offset slightly above
                      fill={graphLineColor}
                      fontSize="4"
                      textAnchor="start"
                      alignmentBaseline="middle"
                    >
                      {currentMultiplier.toFixed(2)}x
                    </text>
                  </>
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