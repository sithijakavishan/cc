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

const AdminBalanceLogs = () => {
  const { balanceAdjustmentsLog, users } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterTime, setFilterTime] = useState("all"); // 'all', 'hour', 'day', 'week'

  const getUserEmail = (userId: string) => {
    return users.find(u => u.id === userId)?.email || "Unknown User";
  };

  const filteredAdjustments = useMemo(() => {
    let tempLogs = [...balanceAdjustmentsLog].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Filter by time
    const now = new Date();
    tempLogs = tempLogs.filter(log => {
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
      tempLogs = tempLogs.filter(log =>
        log.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        getUserEmail(log.userId).toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.reason.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.amount.toString().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by type
    if (filterType !== "all") {
      tempLogs = tempLogs.filter(log => log.type === filterType);
    }

    return tempLogs;
  }, [balanceAdjustmentsLog, searchTerm, filterType, filterTime, users]);

  const getTypeBadgeVariant = (type: string) => {
    switch (type) {
      case "deposit":
      case "game_winnings":
        return "default";
      case "withdrawal":
      case "game_bet":
        return "destructive";
      case "admin_adjustment":
        return "secondary";
      default:
        return "outline";
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Balance Adjustment Logs</h1>
      <p className="text-muted-foreground">
        Track all changes to user balances, including deposits, withdrawals, game outcomes, and admin adjustments.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>All Balance Adjustments</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <Input
              placeholder="Search by ID, user email, type, reason..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm flex-grow"
            />
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="deposit">Deposit</SelectItem>
                <SelectItem value="withdrawal">Withdrawal</SelectItem>
                <SelectItem value="game_winnings">Game Winnings</SelectItem>
                <SelectItem value="game_bet">Game Bet</SelectItem>
                <SelectItem value="admin_adjustment">Admin Adjustment</SelectItem>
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
                  <TableHead className="w-[100px]">Log ID</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Related Bet ID</TableHead>
                  <TableHead>Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAdjustments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      No balance adjustments found matching your criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredAdjustments.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-medium text-xs">{log.id.substring(0, 8)}...</TableCell>
                      <TableCell className="text-xs">{getUserEmail(log.userId)}</TableCell>
                      <TableCell className={log.amount >= 0 ? "text-green-500 text-xs" : "text-red-500 text-xs"}>
                        {log.amount >= 0 ? `+${log.amount.toLocaleString()}` : log.amount.toLocaleString()} $USD
                      </TableCell>
                      <TableCell>
                        <Badge variant={getTypeBadgeVariant(log.type)} className="text-xs">
                          {log.type.replace(/_/g, ' ').split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs max-w-[200px] truncate">{log.reason}</TableCell>
                      <TableCell className="text-xs">{log.relatedBetId ? `${log.relatedBetId.substring(0, 8)}...` : "N/A"}</TableCell>
                      <TableCell className="text-xs">{format(new Date(log.timestamp), "MMM dd, HH:mm:ss")}</TableCell>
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

export default AdminBalanceLogs;