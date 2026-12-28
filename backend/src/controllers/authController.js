import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { validatePasswordPolicy } from '../utils/passwordValidator.js';
import { validateExistingEmail } from '../utils/emailValidator.js';
import { sendVerificationEmail } from '../utils/emailService.js';
import { getSettingValue } from '../controllers/settingsController.js';

function getJwtSecret() {
  return process.env.JWT_SECRET || 'super_secret_jwt_key_change_in_production';
}

function generateToken(userId, role) {
  const expiresIn = process.env.JWT_EXPIRES_IN || '24h';
  return jwt.sign({ userId, role }, getJwtSecret(), { expiresIn });
}

async function issueVerificationToken(userId, email, name) {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

  await pool.query(
    `UPDATE email_verifications SET expires_at = NOW() WHERE user_id = ? AND verified_at IS NULL`,
    [userId]
  );

  await pool.query(
    `INSERT INTO email_verifications (user_id, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 24 HOUR))`,
    [userId, tokenHash]
  );

  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').trim().replace(/\/+$/, '');
  const verifyPath = `/verify-email?token=${rawToken}`;
  const mailResult = await sendVerificationEmail({
    to: email,
    name,
    verifyUrl: `${clientUrl}${verifyPath}`
  });

  return { verifyPath, mailResult };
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

    const emailCheck = await validateExistingEmail(email);
    if (!emailCheck.valid) {
      return sendError(res, emailCheck.error, 400);
    }
    const cleanEmail = emailCheck.email;

    const passwordCheck = validatePasswordPolicy(password);
    if (!passwordCheck.valid) {
      return sendError(res, passwordCheck.error, 400);
    }

    // Check if email already registered
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [cleanEmail]);
    if (existing.length > 0) {
      return sendError(res, 'An account with this email address already exists', 409);
    }

    // Lookup student role ID
    const [roleRows] = await pool.query("SELECT id FROM roles WHERE name = 'student'");
    const roleId = roleRows.length > 0 ? roleRows[0].id : 3;

    // Hash password
    const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const requireVerification = process.env.EMAIL_REQUIRE_VERIFICATION !== 'false';

    // Insert user (unverified until verified via email link when verification is required)
    const [result] = await pool.query(
      `INSERT INTO users (role_id, name, email, password_hash, email_verified, email_verified_at)
       VALUES (?, ?, ?, ?, ?, ${requireVerification ? 'NULL' : 'NOW()'})`,
      [roleId, name.trim(), cleanEmail, passwordHash, !requireVerification]
    );

    const newUserId = result.insertId;
    if (requestInstructor) {
      await pool.query(
        `INSERT INTO instructor_requests (user_id, expertise, status) VALUES (?, ?, 'pending')`,
        [newUserId, String(expertise || '').trim() || 'Web Development']
      );
    }

    if (requireVerification) {
      let mailState;
      try {
        mailState = await issueVerificationToken(newUserId, cleanEmail, name.trim());
      } catch (mailErr) {
        // Prevent orphaned unverified account in production if mail fails
        await pool.query('DELETE FROM users WHERE id = ?', [newUserId]);
        return sendError(
          res,
          'Could not connect to the email server to deliver your verification email. Please try again later.',
          503
        );
      }

      const { verifyPath, mailResult } = mailState;
      const payload = {
        requiresVerification: true,
        email: cleanEmail,
        emailSent: mailResult.sent,
        instructorRequestPending: Boolean(requestInstructor)
      };
      if (process.env.NODE_ENV !== 'production' && !mailResult.sent) {
        payload.devVerifyUrl = verifyPath;
      }

      return sendSuccess(
        res,
        payload,
        mailResult.sent
          ? 'Account created! Check your inbox for the verification link.'
          : 'Account created! SMTP could not connect from this network, so use the local verification link below.',
        201
      );
    }

    const token = generateToken(newUserId, 'student');

    return sendSuccess(
      res,
      {
        user: {
          id: newUserId,
          name: name.trim(),
          email: cleanEmail,
          role: 'student',
          status: 'active',
          email_verified: true,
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
      `SELECT u.id, u.name, u.email, u.password_hash, u.avatar_url, u.bio, u.status, u.email_verified, r.name AS role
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

    if (process.env.EMAIL_REQUIRE_VERIFICATION !== 'false' && !user.email_verified) {
      return res.status(403).json({
        success: false,
        error: 'Please verify your email address before logging in.',
        requiresVerification: true,
        email: user.email
      });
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

export async function verifyEmail(req, res, next) {
  try {
    const rawToken = req.body?.token || req.query?.token || '';
    const cleanToken = typeof rawToken === 'string' ? rawToken.trim() : '';

    if (!cleanToken) {
      return sendError(res, 'Verification token is required', 400);
    }

    const tokenHash = crypto.createHash('sha256').update(cleanToken).digest('hex');

    const [rows] = await pool.query(
      `SELECT id, user_id
       FROM email_verifications
       WHERE token_hash = ? AND verified_at IS NULL AND expires_at > NOW()
       ORDER BY id DESC
       LIMIT 1`,
      [tokenHash]
    );

    if (rows.length === 0) {
      return sendError(res, 'Invalid or expired verification link. Please request a new one.', 400);
    }

    const { id: recordId, user_id: userId } = rows[0];

    await pool.query(
      `UPDATE users SET email_verified = TRUE, email_verified_at = COALESCE(email_verified_at, NOW()) WHERE id = ?`,
      [userId]
    );
    await pool.query(`UPDATE email_verifications SET verified_at = NOW() WHERE id = ?`, [recordId]);

    return sendSuccess(res, { verified: true }, 'Email verified successfully! You can now log in.');
  } catch (error) {
    next(error);
  }
}

export async function resendVerification(req, res, next) {
  try {
    const { email } = req.body;
    const cleanEmail = typeof email === 'string' ? email.toLowerCase().trim() : '';

    if (!cleanEmail) {
      return sendError(res, 'Email address is required', 400);
    }

    const [users] = await pool.query(
      `SELECT id, name, email, email_verified FROM users WHERE email = ?`,
      [cleanEmail]
    );

    if (users.length === 0) {
      return sendSuccess(
        res,
        {},
        'If an unverified account exists for that email, a verification link has been sent.'
      );
    }

    const user = users[0];
    if (user.email_verified) {
      return sendSuccess(
        res,
        { alreadyVerified: true },
        'This email address is already verified. You can log in now.'
      );
    }

    const { verifyPath, mailResult } = await issueVerificationToken(user.id, user.email, user.name);
    const responseData = { emailSent: mailResult.sent };
    if (process.env.NODE_ENV !== 'production' && !mailResult.sent) {
      responseData.devVerifyUrl = verifyPath;
    }

    return sendSuccess(
      res,
      responseData,
      mailResult.sent
        ? 'A new verification email has been sent to your inbox.'
        : 'A new verification link has been generated.'
    );
  } catch (error) {
    next(error);
  }
}
