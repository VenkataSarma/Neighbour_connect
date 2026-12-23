import rateLimit from 'express-rate-limit';

const message = { success: false, message: 'Too many authentication attempts, please try again later.' };

/** General API traffic. Normal successful browsing must never lock the app out. */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

/** Login, register and password reset attempts. Only failed attempts count. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message,
});

/** Token refresh is called automatically by the web app, so it gets its own budget. */
export const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message,
});

/** Verification emails are user-triggered; keep the budget small to stop abuse. */
export const verificationEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: 'Too many verification emails requested. Please wait a few minutes and try again.',
  },
});

/** Contact form submissions send an email, so limit them to stop spam. */
export const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many contact requests. Please wait a few minutes and try again.',
  },
});

