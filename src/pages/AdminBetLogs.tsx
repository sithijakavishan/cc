"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";

const AdminBetLogs = () => {
  const { betsLog, users } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterGameType, setFilterGameType] = useState("all");
  const [filterOutcome, setFilterOutcome] = useState("all");
  const [filterTime, setFilterTime] = useState("all"); // 'all', 'hour', 'day', 'week'

  const getUserEmail = (userId: string) => {
    return users.find(u => u.id === userId)?.email || "Unknown User";
  };

  const filteredBets = useMemo(() => {
    let tempBets = [...betsLog].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Filter by time
    const now = new Date();
    tempBets = tempBets.filter(log => {
      const logDate = new Date(log.timestamp);
      if (filterTime === "hour") {
        return now.getTime() - logDate.getTime() < 60 * 60 * 1000;
      }
      if (filterTime === "day") {
        return now.getTime() - logDate.getTime() < 24 * 60 * 60 * 1000;
      }
      if (filterTime === "week") {
        return now.getTime() - logDate.getTime() < 7 * 24 * 60 * 60 * 1000;
      }
      return true; // 'all'
    });

    // Filter by search term
    if (searchTerm) {
      tempBets = tempBets.filter(log =>
        log.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        getUserEmail(log.userId).toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.gameType.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.outcome.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.betAmount.toString().includes(searchTerm.toLowerCase()) ||
        log.payout.toString().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by game type
    if (filterGameType !== "all") {
      tempBets = tempBets.filter(log => log.gameType === filterGameType);
    }

    // Filter by outcome
    if (filterOutcome !== "all") {
      tempBets = tempBets.filter(log => log.outcome === filterOutcome);
    }

    return tempBets;
  }, [betsLog, searchTerm, filterGameType, filterOutcome, filterTime, users]);

  const getOutcomeBadgeVariant = (outcome: string) => {
    switch (outcome) {
      case "win":
      case "cashed_out":
        return "default"; // Green-ish
      case "lose":
      case "hit_mine":
        return "destructive"; // Red
      case "push":
        return "secondary"; // Gray
      case "in_progress":
        return "outline"; // Outline
      default:
        return "outline";
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Bet Logs</h1>
      <p className="text-muted-foreground">
        View a comprehensive log of all bets placed across the platform.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>All Bets</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <Input
              placeholder="Search by ID, user email, game, outcome..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm flex-grow"
            />
            <Select value={filterGameType} onValueChange={setFilterGameType}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by Game" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Games</SelectItem>
                <SelectItem value="blackjack">Blackjack</SelectItem>
                <SelectItem value="mines">Mines</SelectItem>
                <SelectItem value="baccarat">Baccarat</SelectItem>
                <SelectItem value="plinko">Plinko</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterOutcome} onValueChange={setFilterOutcome}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by Outcome" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Outcomes</SelectItem>
                <SelectItem value="win">Win</SelectItem>
                <SelectItem value="lose">Lose</SelectItem>
                <SelectItem value="push">Push</SelectItem>
                <SelectItem value="cashed_out">Cashed Out</SelectItem>
                <SelectItem value="hit_mine">Hit Mine</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterTime} onValueChange={setFilterTime}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by Time" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="hour">Last Hour</SelectItem>
                <SelectItem value="day">Last 24 Hours</SelectItem>
                <SelectItem value="week">Last 7 Days</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <ScrollArea className="h-[600px] w-full rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">Bet ID</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Game</TableHead>
                  <TableHead>Bet Amount</TableHead>
                  <TableHead>Outcome</TableHead>
                  <TableHead>Payout</TableHead>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBets.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center">
                      No bets found matching your criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredBets.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-medium text-xs">{log.id.substring(0, 8)}...</TableCell>
                      <TableCell className="text-xs">{getUserEmail(log.userId)}</TableCell>
                      <TableCell className="text-xs">{log.gameType}</TableCell>
                      <TableCell className="text-xs">{log.betAmount.toLocaleString()} $USD</TableCell>
                      <TableCell>
                        <Badge variant={getOutcomeBadgeVariant(log.outcome)} className="text-xs">
                          {log.outcome.replace(/_/g, ' ').split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className={log.payout >= 0 ? "text-green-500 text-xs" : "text-red-500 text-xs"}>
                        {log.payout >= 0 ? `+${log.payout.toLocaleString()}` : log.payout.toLocaleString()} $USD
                      </TableCell>
                      <TableCell className="text-xs">{format(new Date(log.timestamp), "MMM dd, HH:mm:ss")}</TableCell>
                      <TableCell className="text-xs max-w-[150px] truncate">
                        {JSON.stringify(log.details)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminBetLogs;