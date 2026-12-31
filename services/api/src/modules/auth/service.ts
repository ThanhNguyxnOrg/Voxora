import { hashPassword, verifyPassword } from './password.js';
import { signAccessToken } from './accessTokens.js';
import { RefreshTokenService } from './refreshTokens.js';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string | null;
}

export interface AuthUserStore {
  findByEmail(email: string): Promise<AuthUser | null>;
  findById(id: string): Promise<AuthUser | null>;
  create(input: { email: string; displayName: string; passwordHash: string }): Promise<AuthUser>;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  user: Omit<AuthUser, 'passwordHash'>;
}

export class AuthService {
  constructor(
    private readonly users: AuthUserStore,
    private readonly refreshTokens: RefreshTokenService,
    private readonly jwtSecret: string,
    private readonly accessTokenTtlSeconds = 900,
  ) {}

  async register(input: { email: string; displayName: string; password: string }): Promise<AuthSession | null> {
    const email = input.email.trim().toLowerCase();
    if (await this.users.findByEmail(email)) return null;

    let user: AuthUser;
    try {
      user = await this.users.create({
        email,
        displayName: input.displayName.trim(),
        passwordHash: await hashPassword(input.password),
      });
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === '23505') {
        return null;
      }
      throw error;
    }
    return this.createSession(user);
  }

  async login(emailInput: string, password: string): Promise<AuthSession | null> {
    const user = await this.users.findByEmail(emailInput.trim().toLowerCase());
    if (!user?.passwordHash || !(await verifyPassword(user.passwordHash, password))) return null;
    return this.createSession(user);
  }

  async refresh(token: string): Promise<AuthSession | null> {
    const rotated = await this.refreshTokens.rotate(token);
    if (!rotated) return null;

    const user = await this.users.findById(rotated.userId);
    if (!user) {
      await this.refreshTokens.revoke(rotated.token);
      return null;
    }

    const accessToken = await signAccessToken(user, this.jwtSecret, this.accessTokenTtlSeconds);
    return {
      accessToken,
      refreshToken: rotated.token,
      user: this.publicUser(user),
    };
  }

  async logout(token: string): Promise<void> {
    await this.refreshTokens.revoke(token);
  }

  private async createSession(user: AuthUser): Promise<AuthSession> {
    return {
      accessToken: await signAccessToken(user, this.jwtSecret, this.accessTokenTtlSeconds),
      refreshToken: await this.refreshTokens.issue(user.id),
      user: this.publicUser(user),
    };
  }

  private publicUser(user: AuthUser): Omit<AuthUser, 'passwordHash'> {
    return { id: user.id, email: user.email, displayName: user.displayName };
  }
}
