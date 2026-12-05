import jwt from 'jsonwebtoken';

const JWT_ISSUER = 'neighbourhood-connect';
const JWT_AUDIENCE = 'web';

/**
 * Refuse to boot with missing or weak secrets. Falling back to a hardcoded
 * default would let anyone forge tokens in production.
 */
const PLACEHOLDER_SECRETS = [/change[-_ ]?me/i, /your[_-]?(super|secret|jwt)/i, /example/i, /default_secret/i];

const requireSecret = (name: string): string => {
  const value = process.env[name];

  const looksLikePlaceholder = value
    ? PLACEHOLDER_SECRETS.some((pattern) => pattern.test(value))
    : false;

  if (!value || value.length < 32 || looksLikePlaceholder) {
    throw new Error(
      `${name} must be set to a random string of at least 32 characters (not a placeholder). ` +
        'Generate one with: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"'
    );
  }

  return value;
};

const JWT_SECRET = requireSecret('JWT_SECRET');
const JWT_REFRESH_SECRET = requireSecret('JWT_REFRESH_SECRET');

// Short-lived access tokens limit the blast radius of a stolen token. The web
// client silently refreshes them via /auth/refresh-token.
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '15m';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '30d';

export interface TokenPayload {
  userId: string;
  role: string;
}

const signOptions = {
  algorithm: 'HS256' as const,
  issuer: JWT_ISSUER,
  audience: JWT_AUDIENCE,
};

export const generateAccessToken = (userId: string, role: string): string => {
  return jwt.sign({ userId, role }, JWT_SECRET, {
    ...signOptions,
    expiresIn: JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
};

export const generateRefreshToken = (userId: string): string => {
  return jwt.sign({ userId }, JWT_REFRESH_SECRET, {
    ...signOptions,
    expiresIn: JWT_REFRESH_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
};

export const verifyAccessToken = (token: string): TokenPayload => {
  try {
    return jwt.verify(token, JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }) as TokenPayload;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Access token expired');
    }
    throw new Error('Invalid or expired access token');
  }
};

export const verifyRefreshToken = (token: string): { userId: string } => {
  try {
    return jwt.verify(token, JWT_REFRESH_SECRET, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    }) as { userId: string };
  } catch {
    throw new Error('Invalid or expired refresh token');
  }
};
