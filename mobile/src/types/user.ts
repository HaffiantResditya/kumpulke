export interface UserProfile {
  id: string;
  email: string;
  name: string;
  phoneNumber?: string;
  createdAt: string;
}

export interface AuthState {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  sessionToken: string | null;
}

