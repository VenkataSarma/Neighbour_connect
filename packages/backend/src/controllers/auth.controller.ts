import { Response, NextFunction } from 'express';
import crypto from 'crypto';
import { AuthRequest } from '../middleware/auth';
import User from '../models/User';
import UserProfile from '../models/UserProfile';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt';
import { sendSuccess, sendError, AppError } from '../utils/apiResponse';
import { sendVerificationEmail, sendPasswordResetEmail } from '../utils/email';
import Session from '../models/Session';
import { createSession, hashToken } from '../utils/session';

export const register = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { email, password, fullName, username, phone, city, locality, dateOfBirth } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }],
    });

    if (existingUser) {
      if (existingUser.email === email.toLowerCase()) {
        return sendError(res, 400, 'Email already registered');
      }
      return sendError(res, 400, 'Username already taken');
    }

    // Generate email verification token
    const emailVerificationToken = crypto.randomBytes(32).toString('hex');
    const emailVerificationExpires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    // Create user
    const user = await User.create({
      email: email.toLowerCase(),
      password,
      fullName,
      username: username.toLowerCase(),
      phone,
      emailVerificationToken,
      emailVerificationExpires,
    });

    // Create user profile
    await UserProfile.create({
      user: user._id,
      city: city || 'Hyderabad',
      locality: locality || '',
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      location: {
        type: 'Point',
        coordinates: [78.4867, 17.3850], // Default Hyderabad coordinates
      },
    });

    // Generate tokens and register a server-side session. Only a hash of the
    // refresh token is stored, so a database leak cannot be replayed.
    const accessToken = generateAccessToken(user._id.toString(), user.role);
    const refreshToken = generateRefreshToken(user._id.toString());

    await createSession({
      userId: user._id,
      refreshToken,
      userAgent: req.headers['user-agent'],
      ip: req.ip,
    });

    // Send verification email
    await sendVerificationEmail(user.email, user.fullName, emailVerificationToken);

    // Return user data with tokens
    return sendSuccess(res, 201, 'Registration successful', {
      user: {
        _id: user._id,
        email: user.email,
        fullName: user.fullName,
        username: user.username,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        preferences: user.preferences,
      },
      accessToken,
      refreshToken,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { email, password } = req.body;

    // Find user with password field
    const user = await User.findByEmail(email);

    if (!user) {
      return sendError(res, 401, 'Invalid email or password');
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return sendError(res, 401, 'Invalid email or password');
    }

    // Check if user is active
    if (!user.isActive) {
      return sendError(res, 403, 'Your account has been deactivated');
    }

    // Check if user is suspended
    if (user.isSuspended) {
      return sendError(res, 403, `Your account has been suspended. Reason: ${user.suspendedReason || 'Policy violation'}`);
    }

    // Generate tokens and register a server-side session.
    const accessToken = generateAccessToken(user._id.toString(), user.role);
    const refreshToken = generateRefreshToken(user._id.toString());

    await createSession({
      userId: user._id,
      refreshToken,
      userAgent: req.headers['user-agent'],
      ip: req.ip,
    });

    await User.updateOne({ _id: user._id }, { $set: { lastSeen: new Date() } });

    // Get user profile
    const profile = await UserProfile.findOne({ user: user._id });

    return sendSuccess(res, 200, 'Login successful', {
      user: {
        _id: user._id,
        email: user.email,
        fullName: user.fullName,
        username: user.username,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        preferences: user.preferences,
        profile,
      },
      accessToken,
      refreshToken,
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      return sendError(res, 400, 'Refresh token is required');
    }

    // Identify the session from the refresh token itself. Logout must work even
    // when the access token has already expired.
    try {
      const decoded = verifyRefreshToken(token);
      await Session.deleteOne({ user: decoded.userId, tokenHash: hashToken(token) });
    } catch {
      // Already logged out / invalid token: treat as a successful no-op so we
      // never leak whether a token was valid.
    }

    return sendSuccess(res, 200, 'Logout successful');
  } catch (error) {
    next(error);
  }
};

export const refreshToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      return sendError(res, 400, 'Refresh token is required');
    }

    // Signature/expiry check. A failure here is a normal expired session.
    let decoded: { userId: string };
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      return sendError(res, 401, 'Invalid or expired refresh token');
    }

    const session = await Session.findOne({
      user: decoded.userId,
      tokenHash: hashToken(token),
    });

    if (!session) {
      // The signature is valid but the token is not an active session. This is
      // what a replayed (already rotated) token looks like, so revoke every
      // session for the account defensively.
      await Session.deleteMany({ user: decoded.userId });
      return sendError(res, 401, 'Session expired. Please login again.');
    }

    if (session.expiresAt.getTime() <= Date.now()) {
      await Session.deleteOne({ _id: session._id });
      return sendError(res, 401, 'Session expired. Please login again.');
    }

    const user = await User.findById(decoded.userId);

    // A suspended or deactivated account must not be able to mint new tokens.
    if (!user || !user.isActive || user.isSuspended) {
      await Session.deleteMany({ user: decoded.userId });
      return sendError(res, 401, 'Account is not active. Please login again.');
    }

    // Rotate: the old refresh token stops working immediately and the client
    // receives a brand new one.
    const newRefreshToken = generateRefreshToken(user._id.toString());
    session.tokenHash = hashToken(newRefreshToken);
    session.lastUsedAt = new Date();
    session.expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await session.save();

    const accessToken = generateAccessToken(user._id.toString(), user.role);

    return sendSuccess(res, 200, 'Token refreshed successfully', {
      accessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    next(error);
  }
};

export const forgotPassword = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { email } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      // Don't reveal if user exists or not
      return sendSuccess(res, 200, 'If the email exists, a password reset link has been sent');
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    const passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    user.passwordResetToken = passwordResetToken;
    user.passwordResetExpires = passwordResetExpires;
    await user.save();

    // Send reset email
    await sendPasswordResetEmail(user.email, user.fullName, resetToken);

    return sendSuccess(res, 200, 'If the email exists, a password reset link has been sent');
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { token, password } = req.body;

    // Hash token
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Find user with valid token
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    }).select('+passwordResetToken +passwordResetExpires');

    if (!user) {
      return sendError(res, 400, 'Invalid or expired reset token');
    }

    // Update password
    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    // Force every device to log in again with the new password.
    await Session.deleteMany({ user: user._id });

    return sendSuccess(res, 200, 'Password reset successful');
  } catch (error) {
    next(error);
  }
};

export const verifyEmail = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { token } = req.body;

    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationExpires: { $gt: Date.now() },
    }).select('+emailVerificationToken +emailVerificationExpires');

    if (!user) {
      return sendError(res, 400, 'Invalid or expired verification token');
    }

    user.isEmailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;
    await user.save();

    return sendSuccess(res, 200, 'Email verified successfully');
  } catch (error) {
    next(error);
  }
};

export const updatePreferences = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { pushNotifications, emailDigests, theme } = req.body;
    const updates: Record<string, unknown> = {};

    if (typeof pushNotifications === 'boolean') {
      updates['preferences.pushNotifications'] = pushNotifications;
    }
    if (typeof emailDigests === 'boolean') {
      updates['preferences.emailDigests'] = emailDigests;
    }
    if (typeof theme === 'string' && ['light', 'dark', 'system'].includes(theme)) {
      updates['preferences.theme'] = theme;
    }

    if (!Object.keys(updates).length) {
      return sendError(res, 400, 'No preferences provided');
    }

    const user = await User.findByIdAndUpdate(
      req.user?.userId,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('preferences');

    return sendSuccess(res, 200, 'Preferences updated successfully', user?.preferences);
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user?.userId).select('+password');

    if (!user) {
      return sendError(res, 404, 'User not found');
    }

    // Verify current password
    const isPasswordValid = await user.comparePassword(currentPassword);

    if (!isPasswordValid) {
      return sendError(res, 401, 'Current password is incorrect');
    }

    // Update password
    user.password = newPassword;
    await user.save();

    // Force every device to log in again with the new password.
    await Session.deleteMany({ user: user._id });

    return sendSuccess(res, 200, 'Password changed successfully');
  } catch (error) {
    next(error);
  }
};

export const getMe = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const user = await User.findById(req.user?.userId);

    if (!user) {
      return sendError(res, 404, 'User not found');
    }

    const profile = await UserProfile.findOne({ user: user._id });

    return sendSuccess(res, 200, 'User retrieved successfully', {
      user: {
        _id: user._id,
        email: user.email,
        fullName: user.fullName,
        username: user.username,
        phone: user.phone,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        isPhoneVerified: user.isPhoneVerified,
        preferences: user.preferences,
        createdAt: user.createdAt,
      },
      profile,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteAccount = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  try {
    const user = await User.findById(req.user?.userId);

    if (!user) {
      return sendError(res, 404, 'User not found');
    }

    // Soft delete
    user.isActive = false;
    await user.save();

    await Session.deleteMany({ user: user._id });

    return sendSuccess(res, 200, 'Account deleted successfully');
  } catch (error) {
    next(error);
  }
};
