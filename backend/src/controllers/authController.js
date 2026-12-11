import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { validatePasswordPolicy } from '../utils/passwordValidator.js';
import { getSettingValue } from '../controllers/settingsController.js';

function getJwtSecret() {
  return process.env.JWT_SECRET || 'super_secret_jwt_key_change_in_production';
}

function generateToken(userId, role) {
  const expiresIn = process.env.JWT_EXPIRES_IN || '24h';
  return jwt.sign({ userId, role }, getJwtSecret(), { expiresIn });
}

export async function register(req, res, next) {
  try {
    const regEnabled = await getSettingValue('enable_registration', 'true');
    if (regEnabled !== 'true') {
      return sendError(res, 'Public registration is currently closed by the administrator.', 403);
    }

    const { name, email, password, requestInstructor = false, expertise = '' } = req.body;

    if (!name || !email || !password) {
      return sendError(res, 'Name, email, and password are required', 400);
    }

    const passwordCheck = validatePasswordPolicy(password);
    if (!passwordCheck.valid) {
      return sendError(res, passwordCheck.error, 400);
    }

    // Check if email already registered
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (existing.length > 0) {
      return sendError(res, 'An account with this email address already exists', 409);
    }

    // Lookup student role ID
    const [roleRows] = await pool.query("SELECT id FROM roles WHERE name = 'student'");
    const roleId = roleRows.length > 0 ? roleRows[0].id : 3;

    // Hash password
    const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Insert user
    const [result] = await pool.query(
      `INSERT INTO users (role_id, name, email, password_hash) VALUES (?, ?, ?, ?)`,
      [roleId, name.trim(), email.toLowerCase().trim(), passwordHash]
    );

    const newUserId = result.insertId;
    if (requestInstructor) {
      await pool.query(
        `INSERT INTO instructor_requests (user_id, expertise, status) VALUES (?, ?, 'pending')`,
        [newUserId, String(expertise || '').trim() || 'Web Development']
      );
    }

    const token = generateToken(newUserId, 'student');

    return sendSuccess(
      res,
      {
        user: {
          id: newUserId,
          name: name.trim(),
          email: email.toLowerCase().trim(),
          role: 'student',
          status: 'active',
          avatar_url: null,
          instructorRequestPending: Boolean(requestInstructor)
        },
        token
      },
      requestInstructor
        ? 'Account created and instructor request sent for administrator review'
        : 'User registered successfully',
      201
    );
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return sendError(res, 'Email and password are required', 400);
    }

    // Query user by email with role
    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.password_hash, u.avatar_url, u.bio, u.status, r.name AS role
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.email = ?`,
      [email.toLowerCase().trim()]
    );

    if (rows.length === 0) {
      return sendError(res, 'Invalid email or password', 401);
    }

    const user = rows[0];

    if (user.status === 'inactive') {
      return sendError(res, 'This account has been deactivated by an administrator.', 403);
    }

    // Verify password hash
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return sendError(res, 'Invalid email or password', 401);
    }

    // Generate token
    const token = generateToken(user.id, user.role);

    return sendSuccess(
      res,
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status || 'active',
          avatar_url: user.avatar_url,
          bio: user.bio
        },
        token
      },
      'Logged in successfully'
    );
  } catch (error) {
    next(error);
  }
}

export async function requestInstructorRole(req, res, next) {
  try {
    const userId = req.user.id;
    if (req.user.role === 'instructor' || req.user.role === 'admin') {
      return sendError(res, 'Your account already has elevated instructor permissions', 400);
    }

    const [existing] = await pool.query(
      `SELECT id FROM instructor_requests WHERE user_id = ? AND status = 'pending' LIMIT 1`,
      [userId]
    );
    if (existing.length > 0) {
      return sendError(res, 'You already have a pending instructor request awaiting review', 400);
    }

    const { expertise = '', motivation = '' } = req.body;
    await pool.query(
      `INSERT INTO instructor_requests (user_id, expertise, motivation, status) VALUES (?, ?, ?, 'pending')`,
      [userId, String(expertise || '').trim() || 'Web Development', String(motivation || '').trim() || null]
    );

    return sendSuccess(res, { status: 'pending' }, 'Instructor access request submitted', 201);
  } catch (error) {
    next(error);
  }
}

export async function getMe(req, res, next) {
  try {
    const [reqRows] = await pool.query(
      `SELECT status, expertise, created_at FROM instructor_requests WHERE user_id = ? ORDER BY id DESC LIMIT 1`,
      [req.user.id]
    );
    return sendSuccess(
      res,
      {
        user: {
          ...req.user,
          instructorRequest: reqRows.length > 0 ? reqRows[0] : null
        }
      },
      'Current user profile retrieved'
    );
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const { name, avatar_url, bio } = req.body;
    const userId = req.user.id;

    await pool.query(
      `UPDATE users 
       SET name = COALESCE(?, name), 
           avatar_url = COALESCE(?, avatar_url), 
           bio = COALESCE(?, bio)
       WHERE id = ?`,
      [name || null, avatar_url || null, bio || null, userId]
    );

    const [updated] = await pool.query(
      `SELECT u.id, u.name, u.email, u.avatar_url, u.bio, r.name AS role
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.id = ?`,
      [userId]
    );

    return sendSuccess(res, { user: updated[0] }, 'Profile updated successfully');
  } catch (error) {
    next(error);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const normalizedEmail = typeof email === 'string' ? email.toLowerCase().trim() : '';

    if (!normalizedEmail) {
      return sendError(res, 'Email address is required', 400);
    }

    const [users] = await pool.query(
      'SELECT id, name, email FROM users WHERE email = ?',
      [normalizedEmail]
    );

    const responseData = {};

    if (users.length > 0) {
      const user = users[0];
      const rawToken = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

      // Invalidate any prior unused reset tokens for this account
      await pool.query(
        'UPDATE password_resets SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL',
        [user.id]
      );

      await pool.query(
        'INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 30 MINUTE))',
        [user.id, tokenHash]
      );

      const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
      const resetPath = `/reset-password?token=${rawToken}`;
      console.log(`[Auth] Password reset link for ${user.email}: ${clientUrl}${resetPath}`);

      if (process.env.NODE_ENV !== 'production') {
        responseData.devResetUrl = resetPath;
        responseData.devResetToken = rawToken;
      }
    }

    return sendSuccess(
      res,
      responseData,
      'If an account with that email exists, password reset instructions have been generated.'
    );
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    const cleanToken = typeof token === 'string' ? token.trim() : '';

    if (!cleanToken) {
      return sendError(res, 'Reset token is required', 400);
    }

    const passwordCheck = validatePasswordPolicy(password);
    if (!passwordCheck.valid) {
      return sendError(res, passwordCheck.error, 400);
    }

    const tokenHash = crypto.createHash('sha256').update(cleanToken).digest('hex');

    const [resetRows] = await pool.query(
      `SELECT id, user_id
       FROM password_resets
       WHERE token_hash = ? AND used_at IS NULL AND expires_at > NOW()
       ORDER BY id DESC
       LIMIT 1`,
      [tokenHash]
    );

    if (resetRows.length === 0) {
      return sendError(res, 'Invalid or expired password reset link. Please request a new one.', 400);
    }

    const { user_id: userId } = resetRows[0];
    const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, userId]);
    await pool.query('UPDATE password_resets SET used_at = NOW() WHERE user_id = ? AND used_at IS NULL', [userId]);

    return sendSuccess(
      res,
      {},
      'Your password has been reset successfully. You can now log in.'
    );
  } catch (error) {
    next(error);
  }
}
