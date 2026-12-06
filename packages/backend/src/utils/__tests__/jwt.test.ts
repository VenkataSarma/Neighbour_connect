import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from '../jwt';

describe('JWT helpers', () => {
  const userId = '507f1f77bcf86cd799439011';

  it('round-trips an access token with its claims', () => {
    const token = generateAccessToken(userId, 'admin');
    const payload = verifyAccessToken(token);

    expect(payload.userId).toBe(userId);
    expect(payload.role).toBe('admin');
  });

  it('round-trips a refresh token', () => {
    const token = generateRefreshToken(userId);

    expect(verifyRefreshToken(token).userId).toBe(userId);
  });

  it('rejects an access token presented as a refresh token', () => {
    const accessToken = generateAccessToken(userId, 'user');

    expect(() => verifyRefreshToken(accessToken)).toThrow(/refresh token/i);
  });

  it('rejects a refresh token presented as an access token', () => {
    const refreshToken = generateRefreshToken(userId);

    expect(() => verifyAccessToken(refreshToken)).toThrow(/access token/i);
  });

  it('rejects a tampered token', () => {
    const token = generateAccessToken(userId, 'user');
    const tampered = `${token.slice(0, -2)}xx`;

    expect(() => verifyAccessToken(tampered)).toThrow(/invalid/i);
  });

  it('rejects a token signed with a different secret', () => {
    // jwt is already a direct dependency, and this mirrors an attacker forging
    // a token with their own key.
    const jwt = require('jsonwebtoken');
    const forged = jwt.sign(
      { userId, role: 'admin' },
      'attacker-secret-attacker-secret-attacker-secret',
      { algorithm: 'HS256', issuer: 'neighbourhood-connect', audience: 'web' }
    );

    expect(() => verifyAccessToken(forged)).toThrow(/invalid/i);
  });
});

describe('JWT secret configuration guards', () => {
  const originalSecret = process.env.JWT_SECRET;

  afterEach(() => {
    process.env.JWT_SECRET = originalSecret;
    jest.resetModules();
  });

  it('refuses to load without a secret', () => {
    delete process.env.JWT_SECRET;
    jest.resetModules();

    expect(() => require('../jwt')).toThrow(/JWT_SECRET/);
  });

  it('refuses a short secret', () => {
    process.env.JWT_SECRET = 'too-short';
    jest.resetModules();

    expect(() => require('../jwt')).toThrow(/at least 32 characters/);
  });

  it('refuses an obvious placeholder secret', () => {
    process.env.JWT_SECRET = 'change-me-please-1234567890-abcdefghij';
    jest.resetModules();

    expect(() => require('../jwt')).toThrow(/placeholder/);
  });
});
