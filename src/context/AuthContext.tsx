"use client";

import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useCallback,
  useEffect,
} from "react";
import { toast } from "sonner"; // Using sonner for toasts

interface User {
  id: string;
  email: string;
  role: "player" | "admin";
  balance: number;
  status: "active" | "banned"; // Added user status
}

interface GlobalGameSettings {
  globalHouseEdge: number; // Percentage, e.g., 2 for 2%
  // Add other global settings here as needed, e.g., rngOverride, payoutMultipliers
}

// --- New Log Interfaces ---
interface BetLog {
  id: string;
  userId: string;
  gameType: string; // e.g., 'blackjack', 'mines', 'baccarat', 'plinko'
  betAmount: number;
  outcome: string; // e.g., 'win', 'lose', 'push', 'cashed_out', 'hit_mine'
  payout: number; // Net change in balance (winnings - bet or -bet)
  details: any; // Store game-specific details (e.g., cards, mines revealed, multipliers)
  timestamp: string;
}

interface BalanceAdjustmentLog {
  id: string;
  userId: string;
  amount: number; // Positive for additions, negative for deductions
  type: string; // e.g., 'deposit', 'game_winnings', 'admin_adjustment', 'game_bet'
  reason: string; // Description of the adjustment
  relatedBetId?: string; // Link to a bet if applicable
  timestamp: string;
}

interface ReportedBet {
  id: string;
  userId: string;
  betLogId: string;
  reportReason: string;
  status: "pending" | "reviewed" | "resolved";
  timestamp: string;
}
// --- End New Log Interfaces ---

interface AuthContextType {
  user: User | null;
  users: User[]; // Added to manage all users
  globalSettings: GlobalGameSettings; // New: Global game settings
  betsLog: BetLog[]; // New: All bets logged
  balanceAdjustmentsLog: BalanceAdjustmentLog[]; // New: All balance adjustments logged
  reportedBets: ReportedBet[]; // New: All reported bets

  login: (email: string, password: string) => void;
  logout: () => void;
  updateBalance: (amount: number, type: string, reason: string, relatedBetId?: string) => void; // For the currently logged-in user
  getUsers: () => User[];
  addUser: (email: string, role: "player" | "admin", initialBalance: number, status: "active" | "banned") => boolean;
  updateUser: (id: string, email: string, role: "player" | "admin", balance: number, status: "active" | "banned") => boolean;
  deleteUser: (id: string) => boolean;
  adjustUserBalance: (id: string, amount: number, reason: string) => boolean;
  updateUserStatus: (id: string, status: "active" | "banned") => boolean; // New function to update status
  updateGlobalHouseEdge: (edge: number) => void; // New: Function to update global house edge

  // New logging functions
  logBet: (userId: string, gameType: string, betAmount: number, outcome: string, payout: number, details: any) => string;
  reportBet: (userId: string, betLogId: string, reason: string) => void;
  updateReportStatus: (reportId: string, newStatus: "pending" | "reviewed" | "resolved") => void;
  resetUserGames: (userIds: string[]) => void; // New: Reset games for selected users
  clearBetsLog: () => void; // New: Clear all bet logs
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_USERS_KEY = "leo_bets_users";
const LOCAL_STORAGE_CURRENT_USER_KEY = "leo_bets_current_user";
const LOCAL_STORAGE_GLOBAL_SETTINGS_KEY = "leo_bets_global_settings";
const LOCAL_STORAGE_BETS_LOG_KEY = "leo_bets_log"; // New: Key for bets log
const LOCAL_STORAGE_BALANCE_ADJUSTMENTS_LOG_KEY = "leo_bets_balance_adjustments_log"; // New: Key for balance adjustments log
const LOCAL_STORAGE_REPORTED_BETS_KEY = "leo_bets_reported_bets"; // New: Key for reported bets

const generateUniqueId = () => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [users, setUsers] = useState<User[]>(() => {
    const storedUsers = localStorage.getItem(LOCAL_STORAGE_USERS_KEY);
    if (storedUsers) {
      return JSON.parse(storedUsers);
    }
    // Initialize with default admin and player if no users exist
    return [
      { id: generateUniqueId(), email: "admin@example.com", role: "admin", balance: 100000, status: "active" },
      { id: generateUniqueId(), email: "player@example.com", role: "player", balance: 1000, status: "active" },
    ];
  });

  const [user, setUser] = useState<User | null>(() => {
    const storedCurrentUser = localStorage.getItem(LOCAL_STORAGE_CURRENT_USER_KEY);
    return storedCurrentUser ? JSON.parse(storedCurrentUser) : null;
  });

  const [globalSettings, setGlobalSettings] = useState<GlobalGameSettings>(() => {
    const storedSettings = localStorage.getItem(LOCAL_STORAGE_GLOBAL_SETTINGS_KEY);
    if (storedSettings) {
      return JSON.parse(storedSettings);
    }
    return { globalHouseEdge: 2 }; // Default global house edge 2%
  });

  // New log states
  const [betsLog, setBetsLog] = useState<BetLog[]>(() => {
    const storedLogs = localStorage.getItem(LOCAL_STORAGE_BETS_LOG_KEY);
    return storedLogs ? JSON.parse(storedLogs) : [];
  });

  const [balanceAdjustmentsLog, setBalanceAdjustmentsLog] = useState<BalanceAdjustmentLog[]>(() => {
    const storedLogs = localStorage.getItem(LOCAL_STORAGE_BALANCE_ADJUSTMENTS_LOG_KEY);
    return storedLogs ? JSON.parse(storedLogs) : [];
  });

  const [reportedBets, setReportedBets] = useState<ReportedBet[]>(() => {
    const storedReports = localStorage.getItem(LOCAL_STORAGE_REPORTED_BETS_KEY);
    return storedReports ? JSON.parse(storedReports) : [];
  });

  // Persist users to localStorage whenever the users state changes
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_USERS_KEY, JSON.stringify(users));
  }, [users]);

  // Persist current user to localStorage whenever the user state changes
  useEffect(() => {
    if (user) {
      localStorage.setItem(LOCAL_STORAGE_CURRENT_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(LOCAL_STORAGE_CURRENT_USER_KEY);
    }
  }, [user]);

  // Persist global settings to localStorage whenever the globalSettings state changes
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_GLOBAL_SETTINGS_KEY, JSON.stringify(globalSettings));
  }, [globalSettings]);

  // Persist new log states
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_BETS_LOG_KEY, JSON.stringify(betsLog));
  }, [betsLog]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_BALANCE_ADJUSTMENTS_LOG_KEY, JSON.stringify(balanceAdjustmentsLog));
  }, [balanceAdjustmentsLog]);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_REPORTED_BETS_KEY, JSON.stringify(reportedBets));
  }, [reportedBets]);


  const login = useCallback((email: string, password: string) => {
    const foundUser = users.find(u => u.email === email && password === "password");

    if (foundUser) {
      if (foundUser.status === "banned") {
        toast.error("Your account has been banned.");
        return false;
      }
      setUser(foundUser);
      toast.success(`Welcome to Leo Bets, ${foundUser.email}!`);
      return true;
    } else {
      toast.error("Simulated login failed: Invalid credentials");
      return false;
    }
  }, [users]);

  const logout = useCallback(() => {
    setUser(null);
    toast.info("You have been logged out.");
  }, []);

  // New: Function to log balance adjustments
  const logBalanceAdjustment = useCallback((userId: string, amount: number, type: string, reason: string, relatedBetId?: string) => {
    const newLog: BalanceAdjustmentLog = {
      id: generateUniqueId(),
      userId,
      amount,
      type,
      reason,
      relatedBetId,
      timestamp: new Date().toISOString(),
    };
    setBalanceAdjustmentsLog(prev => [...prev, newLog]);
  }, []);

  const updateBalance = useCallback((amount: number, type: string, reason: string, relatedBetId?: string) => {
    setUser((prevUser) => {
      if (!prevUser) return null;
      const newBalance = prevUser.balance + amount;
      if (newBalance < 0 && type !== "game_bet") { // Allow negative balance temporarily for game bets, but not for other deductions
        toast.error("Insufficient funds.");
        return prevUser;
      }
      
      // Log the balance adjustment
      logBalanceAdjustment(prevUser.id, amount, type, reason, relatedBetId);

      // Also update the user in the global users list
      setUsers(currentUsers =>
        currentUsers.map(u =>
          u.id === prevUser.id ? { ...u, balance: newBalance } : u
        )
      );
      return { ...prevUser, balance: newBalance };
    });
  }, [logBalanceAdjustment]);

  const getUsers = useCallback(() => {
    return users;
  }, [users]);

  const addUser = useCallback((email: string, role: "player" | "admin", initialBalance: number, status: "active" | "banned") => {
    if (users.some(u => u.email === email)) {
      toast.error("User with this email already exists.");
      return false;
    }
    const newUser: User = {
      id: generateUniqueId(),
      email,
      role,
      balance: initialBalance,
      status,
    };
    setUsers(prevUsers => [...prevUsers, newUser]);
    logBalanceAdjustment(newUser.id, initialBalance, "admin_deposit", "Initial balance for new user");
    toast.success(`User ${email} created successfully.`);
    return true;
  }, [users, logBalanceAdjustment]);

  const updateUser = useCallback((id: string, email: string, role: "player" | "admin", balance: number, status: "active" | "banned") => {
    const userToUpdate = users.find(u => u.id === id);
    if (!userToUpdate) return false;

    const userExists = users.some(u => u.email === email && u.id !== id);
    if (userExists) {
      toast.error("Another user with this email already exists.");
      return false;
    }

    const oldBalance = userToUpdate.balance;
    const balanceDiff = balance - oldBalance;
    if (balanceDiff !== 0) {
      logBalanceAdjustment(id, balanceDiff, "admin_adjustment", `Admin updated user balance from ${oldBalance} to ${balance}`);
    }

    setUsers(prevUsers =>
      prevUsers.map(u =>
        u.id === id ? { ...u, email, role, balance, status } : u
      )
    );
    // If the updated user is the currently logged-in user, update their state too
    setUser(prevUser => (prevUser && prevUser.id === id) ? { ...prevUser, email, role, balance, status } : prevUser);
    toast.success(`User ${email} updated successfully.`);
    return true;
  }, [users, logBalanceAdjustment]);

  const deleteUser = useCallback((id: string) => {
    if (user && user.id === id) {
      toast.error("Cannot delete the currently logged-in user.");
      return false;
    }
    setUsers(prevUsers => prevUsers.filter(u => u.id !== id));
    // Optionally, also remove their logs, but for now, we'll keep them for history
    toast.success("User deleted successfully.");
    return true;
  }, [users, user]);

  const adjustUserBalance = useCallback((id: string, amount: number, reason: string) => {
    setUsers(prevUsers =>
      prevUsers.map(u => {
        if (u.id === id) {
          const newBalance = u.balance + amount;
          if (newBalance < 0) {
            toast.error(`Cannot set negative balance for user ${u.email}.`);
            return u; // Prevent negative balance
          }
          logBalanceAdjustment(id, amount, "admin_adjustment", reason);
          toast.success(`Balance for ${u.email} adjusted by ${amount}.`);
          // If the adjusted user is the currently logged-in user, update their state too
          if (user && user.id === id) {
            setUser(prevUser => (prevUser ? { ...prevUser, balance: newBalance } : null));
          }
          return { ...u, balance: newBalance };
        }
        return u;
      })
    );
    return true;
  }, [user, logBalanceAdjustment]);

  const updateUserStatus = useCallback((id: string, newStatus: "active" | "banned") => {
    if (user && user.id === id && newStatus === "banned") {
      toast.error("Cannot ban the currently logged-in user.");
      return false;
    }
    setUsers(prevUsers =>
      prevUsers.map(u =>
        u.id === id ? { ...u, status: newStatus } : u
      )
    );
    // If the updated user is the currently logged-in user, update their state too
    setUser(prevUser => (prevUser && prevUser.id === id) ? { ...prevUser, status: newStatus } : prevUser);
    toast.success(`User status for ${users.find(u => u.id === id)?.email} updated to ${newStatus}.`);
    return true;
  }, [users, user]);

  const updateGlobalHouseEdge = useCallback((edge: number) => {
    setGlobalSettings(prevSettings => ({ ...prevSettings, globalHouseEdge: edge }));
    toast.success(`Global House Edge set to ${edge}%.`);
  }, []);

  // New: Function to log a bet
  const logBet = useCallback((userId: string, gameType: string, betAmount: number, outcome: string, payout: number, details: any): string => {
    const betId = generateUniqueId();
    const newLog: BetLog = {
      id: betId,
      userId,
      gameType,
      betAmount,
      outcome,
      payout,
      details,
      timestamp: new Date().toISOString(),
    };
    setBetsLog(prev => [...prev, newLog]);
    return betId;
  }, []);

  // New: Function for players to report a bet
  const reportBet = useCallback((userId: string, betLogId: string, reason: string) => {
    const newReport: ReportedBet = {
      id: generateUniqueId(),
      userId,
      betLogId,
      reportReason: reason,
      status: "pending",
      timestamp: new Date().toISOString(),
    };
    setReportedBets(prev => [...prev, newReport]);
    toast.success("Your report has been submitted and will be reviewed.");
  }, []);

  // New: Function for admin to update report status
  const updateReportStatus = useCallback((reportId: string, newStatus: "pending" | "reviewed" | "resolved") => {
    setReportedBets(prev => prev.map(report => 
      report.id === reportId ? { ...report, status: newStatus, timestamp: new Date().toISOString() } : report
    ));
    toast.success(`Report status updated to ${newStatus}.`);
  }, []);

  const resetUserGames = useCallback((userIds: string[]) => {
    // Games use localStorage with keys like:
    // blackjackActiveRound, blackjackGamePreferences
    // baccaratActiveGame, baccaratGamePreferences
    // minesActiveGame, minesGamePreferences
    // plinkoActiveGame, plinkoGamePreferences
    const gamePrefixes = ["blackjack", "baccarat", "mines", "plinko"];
    const suffixes = ["ActiveRound", "ActiveGame", "GamePreferences", "Preferences"];
    
    gamePrefixes.forEach((prefix) => {
      suffixes.forEach((suffix) => {
        const key = `${prefix}${suffix}`;
        localStorage.removeItem(key);
      });
    });
    
    toast.success(`Game states cleared for all players.`);
  }, []);

  const clearBetsLog = useCallback(() => {
    setBetsLog([]);
    toast.success("All bet statistics have been cleared.");
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        users,
        globalSettings,
        betsLog,
        balanceAdjustmentsLog,
        reportedBets,
        login,
        logout,
        updateBalance,
        getUsers,
        addUser,
        updateUser,
        deleteUser,
        adjustUserBalance,
        updateUserStatus,
        updateGlobalHouseEdge,
        logBet,
        reportBet,
        updateReportStatus,
        resetUserGames,
        clearBetsLog,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};