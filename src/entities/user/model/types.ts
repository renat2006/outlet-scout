export type TeamUserRole = "agent" | "admin";
export type TeamUserStatus = "active" | "blocked";

export interface TeamUserFilters {
  q?: string;
  role?: TeamUserRole;
  status?: TeamUserStatus;
}

export interface TeamStats {
  total: number;
  admins: number;
  agents: number;
  blocked: number;
}

export interface TeamUserSummary {
  id: string;
  telegramId: number;
  firstName: string;
  lastName: string | null;
  username: string | null;
  photoUrl: string | null;
  role: TeamUserRole;
  status: TeamUserStatus;
  isBootstrapAdmin: boolean;
  visitCount: number;
  lastVisitAt: string | null;
  lastLoginAt: string;
  createdAt: string;
}
