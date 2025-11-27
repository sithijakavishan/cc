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
import { Button } from "@/components/ui/button";
import { Check, X, RotateCw } from "lucide-react";

const AdminReportedBets = () => {
  const { reportedBets, users, betsLog, updateReportStatus } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterTime, setFilterTime] = useState("all"); // 'all', 'hour', 'day', 'week'

  const getUserEmail = (userId: string) => {
    return users.find(u => u.id === userId)?.email || "Unknown User";
  };

  const getBetDetails = (betLogId: string) => {
    return betsLog.find(bet => bet.id === betLogId);
  };

  const filteredReports = useMemo(() => {
    let tempReports = [...reportedBets].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Filter by time
    const now = new Date();
    tempReports = tempReports.filter(report => {
      const reportDate = new Date(report.timestamp);
      if (filterTime === "hour") {
        return now.getTime() - reportDate.getTime() < 60 * 60 * 1000;
      }
      if (filterTime === "day") {
        return now.getTime() - reportDate.getTime() < 24 * 60 * 60 * 1000;
      }
      if (filterTime === "week") {
        return now.getTime() - reportDate.getTime() < 7 * 24 * 60 * 60 * 1000;
      }
      return true; // 'all'
    });

    // Filter by search term
    if (searchTerm) {
      tempReports = tempReports.filter(report =>
        report.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        getUserEmail(report.userId).toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.betLogId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.reportReason.toLowerCase().includes(searchTerm.toLowerCase()) ||
        report.status.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by status
    if (filterStatus !== "all") {
      tempReports = tempReports.filter(report => report.status === filterStatus);
    }

    return tempReports;
  }, [reportedBets, searchTerm, filterStatus, filterTime, users, betsLog]);

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "pending":
        return "secondary";
      case "reviewed":
        return "outline";
      case "resolved":
        return "default";
      default:
        return "outline";
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Reported Bets</h1>
      <p className="text-muted-foreground">
        Manage and review issues reported by players regarding specific bets.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>All Reported Issues</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-4 mb-4">
            <Input
              placeholder="Search by report ID, user email, bet ID, reason..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm flex-grow"
            />
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="reviewed">Reviewed</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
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
                  <TableHead className="w-[100px]">Report ID</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Bet ID</TableHead>
                  <TableHead>Game Type</TableHead>
                  <TableHead>Bet Outcome</TableHead>
                  <TableHead>Reason</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Timestamp</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredReports.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="h-24 text-center">
                      No reported bets found matching your criteria.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredReports.map((report) => {
                    const bet = getBetDetails(report.betLogId);
                    return (
                      <TableRow key={report.id}>
                        <TableCell className="font-medium text-xs">{report.id.substring(0, 8)}...</TableCell>
                        <TableCell className="text-xs">{getUserEmail(report.userId)}</TableCell>
                        <TableCell className="text-xs">{report.betLogId.substring(0, 8)}...</TableCell>
                        <TableCell className="text-xs">{bet?.gameType || "N/A"}</TableCell>
                        <TableCell className="text-xs">{bet?.outcome || "N/A"}</TableCell>
                        <TableCell className="text-xs max-w-[200px] truncate">{report.reportReason}</TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadgeVariant(report.status)} className="text-xs">
                            {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">{format(new Date(report.timestamp), "MMM dd, HH:mm:ss")}</TableCell>
                        <TableCell className="text-right flex items-center justify-end space-x-2">
                          {report.status === "pending" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => updateReportStatus(report.id, "reviewed")}
                              title="Mark as Reviewed"
                            >
                              <RotateCw className="h-4 w-4" />
                            </Button>
                          )}
                          {(report.status === "pending" || report.status === "reviewed") && (
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => updateReportStatus(report.id, "resolved")}
                              title="Mark as Resolved"
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                          )}
                          {report.status === "resolved" && (
                            <Button
                              variant="secondary"
                              size="sm"
                              disabled
                              title="Resolved"
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminReportedBets;