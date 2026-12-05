/** Mirrors AuthResponse.UserInfo on the backend. */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

/** Mirrors AuthResponse / TokenPairResponse on the backend. */
export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  /** Access token lifetime in seconds. */
  expiresIn: number;
  user: AuthUser;
}

/** What the browser keeps between visits. */
export interface Session {
  accessToken: string;
  refreshToken: string;
  /** Epoch ms at which the access token expires. */
  expiresAt: number;
  user: AuthUser;
}