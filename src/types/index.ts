export type SportType =
  | 'Cricket'
  | 'Football'
  | 'Badminton'
  | 'Basketball'
  | 'Volleyball'
  | 'Table Tennis';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Competitive';

export type TimeWindow = 'Mornings' | 'Free Periods' | 'Evenings' | 'Weekends';

export type AvailabilityOption =
  | 'Evenings'
  | 'Weekends'
  | 'Mornings'
  | 'Free Periods'
  | 'Flexible';

export type GameStatus = 'open' | 'full' | 'completed' | 'cancelled';

export type UserRole = 'player' | 'admin';

export type UserStatus = 'active' | 'deactivated';

export interface UserPreferences {
  notifications: boolean;
  theme: 'light' | 'dark';
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  photoURL?: string;
  role: UserRole;
  status: UserStatus;
  affiliation?: string;
  bio?: string;
  availability?: AvailabilityOption;
  preferredSports: SportType[];
  skillLevel: SkillLevel;
  gamesPlayedCount: number;
  gamesHostedCount: number;
  preferences: UserPreferences;
  createdAt: unknown;
  lastLoginAt: unknown;
}

export interface PlayerProfile {
  uid: string;
  fullName: string;
  photoURL?: string;
  affiliation?: string;
  bio?: string;
  availability?: AvailabilityOption;
  preferredSports: SportType[];
  skillLevel: SkillLevel;
  status: UserStatus;
  gamesPlayedCount: number;
  gamesHostedCount: number;
  updatedAt: unknown;
}

export interface Game {
  gameId: string;
  hostId: string;
  hostName: string;
  hostPhoto?: string;
  sport: SportType;
  title: string;
  location: string;
  dateTime: string;
  timeWindow: TimeWindow;
  durationMinutes: number;
  maxPlayers: number;
  currentPlayersCount: number;
  playerIds: string[];
  skillLevel: SkillLevel;
  convenienceFeeNote?: string;
  whatsappLink?: string;
  notes?: string;
  status: GameStatus;
  createdAt: unknown;
  updatedAt: unknown;
}

export type NotificationType = 'game_join' | 'game_cancel' | 'game_invite' | 'system';

export interface AppNotification {
  id: string;
  recipientId: string;
  senderId: string;
  senderName?: string;
  type: NotificationType;
  message: string;
  gameId?: string;
  isRead: boolean;
  createdAt: unknown;
}

export interface PilotFeedback {
  id: string;
  userId: string;
  userName?: string;
  gameId?: string;
  savedTimeOverWhatsApp: boolean;
  rating: number;
  wouldUseAgain: boolean;
  willingToPay40INR: boolean;
  comments?: string;
  createdAt: unknown;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
