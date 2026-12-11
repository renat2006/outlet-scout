type UserRole = "agent" | "admin";

export interface SessionUser {
  id: string;
  telegramId: number;
  firstName: string;
  lastName: string | null;
  username: string | null;
  photoUrl: string | null;
  role: UserRole;
}

export interface CurrentSession {
  user: SessionUser;
}
