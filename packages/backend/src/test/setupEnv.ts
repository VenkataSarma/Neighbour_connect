/**
 * Jest setup: provide deterministic, non-placeholder secrets before any module
 * that validates `process.env` is imported.
 *
 * These values are only used by the test runner. They intentionally look random
 * because the JWT helper rejects placeholder-looking secrets.
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = '4f9c2a7e1b8d3f6a0c5e9b2d7f4a1c8e6b3d9f2a5c7e0b4d8f1a6c3e9b2d5f7a';
process.env.JWT_REFRESH_SECRET = '9a1c4e7f0b3d6a2c5e8f1b4d7a0c3e6f9b2d5a8c1e4f7b0d3a6c9e2f5b8d1a4c';
