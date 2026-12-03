import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { getSettingValue } from '../controllers/settingsController.js';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_change_in_production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';

function generateToken(userId, role) {
  return jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export async function register(req, res, next) {
  try {
    const regEnabled = await getSettingValue('enable_registration', 'true');
    if (regEnabled !== 'true') {
      return sendError(res, 'Public registration is currently closed by the administrator.', 403);
    }

    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return sendError(res, 'Name, email, and password are required', 400);
    }

    if (password.length < 6) {
      return sendError(res, 'Password must be at least 6 characters long', 400);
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
    const token = generateToken(newUserId, 'student');

    return sendSuccess(
      res,
      {
        user: {
          id: newUserId,
          name: name.trim(),
          email: email.toLowerCase().trim(),
          role: 'student',
          avatar_url: null
        },
        token
      },
      'User registered successfully',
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
      `SELECT u.id, u.name, u.email, u.password_hash, u.avatar_url, u.bio, r.name AS role
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.email = ?`,
      [email.toLowerCase().trim()]
    );

    if (rows.length === 0) {
      return sendError(res, 'Invalid email or password', 401);
    }

    const user = rows[0];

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

export async function getMe(req, res) {
  return sendSuccess(res, { user: req.user }, 'Current user profile retrieved');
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
