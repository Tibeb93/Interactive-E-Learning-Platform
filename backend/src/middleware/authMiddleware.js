import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { sendError } from '../utils/responseHandler.js';

export async function authenticateToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ') 
      ? authHeader.split(' ')[1] 
      : null;

    if (!token) {
      return sendError(res, 'Authentication token required', 401);
    }

    const secret = process.env.JWT_SECRET || 'super_secret_jwt_key_change_in_production';
    const decoded = jwt.verify(token, secret);

    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.avatar_url, u.status, u.email_verified, u.role_id, r.name AS role 
       FROM users u 
       JOIN roles r ON u.role_id = r.id 
       WHERE u.id = ?`,
      [decoded.userId]
    );

    if (rows.length === 0) {
      return sendError(res, 'User session no longer valid', 401);
    }

    if (rows[0].status === 'inactive') {
      return sendError(res, 'Your account has been deactivated. Contact an administrator.', 403);
    }

    req.user = rows[0];
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return sendError(res, 'Session expired. Please log in again.', 401);
    }
    return sendError(res, 'Invalid authentication token', 401);
  }
}

export async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ') 
      ? authHeader.split(' ')[1] 
      : null;

    if (!token) {
      return next();
    }

    const secret = process.env.JWT_SECRET || 'super_secret_jwt_key_change_in_production';
    const decoded = jwt.verify(token, secret);

    const [rows] = await pool.query(
      `SELECT u.id, u.name, u.email, u.avatar_url, u.status, u.email_verified, u.role_id, r.name AS role 
       FROM users u 
       JOIN roles r ON u.role_id = r.id 
       WHERE u.id = ?`,
      [decoded.userId]
    );

    if (rows.length > 0 && rows[0].status !== 'inactive') {
      req.user = rows[0];
    }
  } catch {
    // If token is invalid or expired in optionalAuth, proceed as guest
  }
  next();
}
