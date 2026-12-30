import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import pool from '../config/db.js';
import { THUMBNAILS_DIR } from '../config/paths.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { validatePasswordPolicy } from '../utils/passwordValidator.js';
import { sendContactReplyEmail } from '../utils/emailService.js';

const ALLOWED_IMAGE_MIME = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif'
};

// GET /api/admin/stats - Platform aggregates
export async function getAdminStats(req, res, next) {
  try {
    const [userCounts] = await pool.query(
      `SELECT r.name AS role_name, COUNT(u.id) AS count 
       FROM roles r 
       LEFT JOIN users u ON r.id = u.role_id 
       GROUP BY r.id, r.name`
    );

    const [courseStats] = await pool.query(
      `SELECT 
         COUNT(*) AS total_courses,
         SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published_courses,
         SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) AS draft_courses
       FROM courses`
    );

    const [enrollmentStats] = await pool.query(
      `SELECT COUNT(*) AS total_enrollments FROM enrollments`
    );

    const [exerciseStats] = await pool.query(
      `SELECT 
         COUNT(*) AS total_submissions,
         SUM(CASE WHEN passed = TRUE THEN 1 ELSE 0 END) AS passed_submissions
       FROM exercise_submissions`
    );

    const [certificateStats] = await pool.query(
      `SELECT COUNT(*) AS total_certificates FROM certificates`
    );

    const [lessonStats] = await pool.query(`SELECT COUNT(*) AS total_lessons FROM lessons`);
    const [pendingReqStats] = await pool.query(
      `SELECT COUNT(*) AS count FROM instructor_requests WHERE status = 'pending'`
    );
    const [openRepStats] = await pool.query(
      `SELECT COUNT(*) AS count FROM content_reports WHERE status = 'open'`
    );

    // Build last 6 months activity series for chart
    const [monthlyUsers] = await pool.query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m') AS ym, COUNT(*) AS count
       FROM users
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
       GROUP BY ym`
    );
    const [monthlyEnrolls] = await pool.query(
      `SELECT DATE_FORMAT(enrolled_at, '%Y-%m') AS ym, COUNT(*) AS count
       FROM enrollments
       WHERE enrolled_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
       GROUP BY ym`
    );

    const userMap = Object.fromEntries(monthlyUsers.map((r) => [r.ym, Number(r.count)]));
    const enrollMap = Object.fromEntries(monthlyEnrolls.map((r) => [r.ym, Number(r.count)]));
    const monthlyActivity = [];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyActivity.push({
        ym,
        label: monthNames[d.getMonth()],
        newUsers: userMap[ym] || 0,
        enrollments: enrollMap[ym] || 0
      });
    }

    const [recentActivity] = await pool.query(
      `SELECT c.certificate_code, c.issued_at, u.name AS student_name, crs.title AS course_title
       FROM certificates c
       JOIN enrollments e ON c.enrollment_id = e.id
       JOIN users u ON e.user_id = u.id
       JOIN courses crs ON e.course_id = crs.id
       ORDER BY c.issued_at DESC LIMIT 5`
    );

    return sendSuccess(res, {
      users: userCounts,
      courses: courseStats[0],
      lessonsCount: lessonStats[0]?.total_lessons || 0,
      pendingRequestsCount: pendingReqStats[0]?.count || 0,
      openReportsCount: openRepStats[0]?.count || 0,
      enrollments: enrollmentStats[0].total_enrollments,
      exercises: exerciseStats[0],
      certificates: certificateStats[0].total_certificates,
      monthlyActivity,
      recentCertificates: recentActivity
    }, 'Admin statistics retrieved');
  } catch (error) {
    next(error);
  }
}

// GET /api/admin/users - Directory of all users
export async function getAdminUsers(req, res, next) {
  try {
    const [users] = await pool.query(
      `SELECT u.id, u.name, u.email, u.avatar_url, u.bio, u.status, u.role_id, r.name AS role, u.created_at,
              (SELECT COUNT(*) FROM enrollments WHERE user_id = u.id) AS enrollments_count,
              (SELECT COUNT(*) FROM certificates c JOIN enrollments e ON c.enrollment_id = e.id WHERE e.user_id = u.id) AS certificates_count,
              (SELECT status FROM instructor_requests WHERE user_id = u.id ORDER BY id DESC LIMIT 1) AS instructor_request_status
       FROM users u
       JOIN roles r ON u.role_id = r.id
       ORDER BY u.created_at DESC`
    );

    return sendSuccess(res, { users }, 'User directory retrieved');
  } catch (error) {
    next(error);
  }
}

// POST /api/admin/users - Admin creates a new user account
export async function createAdminUser(req, res, next) {
  try {
    const { name, email, password, role = 'student', bio = '', avatar_url = '' } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return sendError(res, 'Name, email, and password are required', 400);
    }
    const passwordCheck = validatePasswordPolicy(password);
    if (!passwordCheck.valid) {
      return sendError(res, passwordCheck.error, 400);
    }
    if (!['student', 'instructor', 'admin'].includes(role)) {
      return sendError(res, 'Invalid role selected', 400);
    }

    const cleanEmail = email.toLowerCase().trim();
    const [existing] = await pool.query(`SELECT id FROM users WHERE email = ?`, [cleanEmail]);
    if (existing.length > 0) {
      return sendError(res, 'An account with this email already exists', 409);
    }

    const [roleRows] = await pool.query(`SELECT id FROM roles WHERE name = ?`, [role]);
    if (roleRows.length === 0) return sendError(res, 'Role not found', 400);

    const passwordHash = await bcrypt.hash(password, Number(process.env.BCRYPT_SALT_ROUNDS) || 10);
    const [result] = await pool.query(
      `INSERT INTO users (role_id, name, email, password_hash, bio, avatar_url, email_verified, email_verified_at)
       VALUES (?, ?, ?, ?, ?, ?, TRUE, NOW())`,
      [roleRows[0].id, name.trim(), cleanEmail, passwordHash, bio.trim() || null, avatar_url.trim() || null]
    );

    const [created] = await pool.query(
      `SELECT u.id, u.name, u.email, u.avatar_url, u.bio, u.role_id, r.name AS role, u.created_at,
              0 AS enrollments_count, 0 AS certificates_count
       FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?`,
      [result.insertId]
    );

    return sendSuccess(res, { user: created[0] }, 'User account created', 201);
  } catch (error) {
    next(error);
  }
}

// PUT /api/admin/users/:id - Edit full user account details (name, email, role, bio, optional password)
export async function updateAdminUser(req, res, next) {
  try {
    const targetUserId = Number(req.params.id);
    const { name, email, role, bio, avatar_url, password } = req.body;

    const [rows] = await pool.query(
      `SELECT u.*, r.name AS role_name FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?`,
      [targetUserId]
    );
    if (rows.length === 0) return sendError(res, 'User not found', 404);
    const existing = rows[0];

    const nextRole = role || existing.role_name;
    if (!['student', 'instructor', 'admin'].includes(nextRole)) {
      return sendError(res, 'Valid role required: student, instructor, or admin', 400);
    }
    if (targetUserId === req.user.id && nextRole !== 'admin') {
      return sendError(res, 'You cannot demote your own administrator account', 400);
    }

    const [roleRows] = await pool.query(`SELECT id FROM roles WHERE name = ?`, [nextRole]);
    if (roleRows.length === 0) return sendError(res, 'Role not recognized', 400);

    const nextEmail = email ? email.toLowerCase().trim() : existing.email;
    if (nextEmail !== existing.email) {
      const [dup] = await pool.query(`SELECT id FROM users WHERE email = ? AND id != ?`, [nextEmail, targetUserId]);
      if (dup.length > 0) {
        return sendError(res, 'Another account is already using that email address', 409);
      }
    }

    let nextPasswordHash = existing.password_hash;
    if (password && password.trim().length > 0) {
      const passwordCheck = validatePasswordPolicy(password.trim());
      if (!passwordCheck.valid) {
        return sendError(res, passwordCheck.error, 400);
      }
      nextPasswordHash = await bcrypt.hash(password.trim(), Number(process.env.BCRYPT_SALT_ROUNDS) || 10);
    }

    await pool.query(
      `UPDATE users
       SET name = ?, email = ?, role_id = ?, bio = ?, avatar_url = ?, password_hash = ?
       WHERE id = ?`,
      [
        name?.trim() || existing.name,
        nextEmail,
        roleRows[0].id,
        bio !== undefined ? (bio.trim() || null) : existing.bio,
        avatar_url !== undefined ? (avatar_url.trim() || null) : existing.avatar_url,
        nextPasswordHash,
        targetUserId
      ]
    );

    const [updated] = await pool.query(
      `SELECT u.id, u.name, u.email, u.avatar_url, u.bio, u.role_id, r.name AS role, u.created_at,
              (SELECT COUNT(*) FROM enrollments WHERE user_id = u.id) AS enrollments_count,
              (SELECT COUNT(*) FROM certificates c JOIN enrollments e ON c.enrollment_id = e.id WHERE e.user_id = u.id) AS certificates_count
       FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ?`,
      [targetUserId]
    );

    return sendSuccess(res, { user: updated[0] }, 'User account updated');
  } catch (error) {
    next(error);
  }
}

// DELETE /api/admin/users/:id - Remove user account safely
export async function deleteAdminUser(req, res, next) {
  try {
    const targetUserId = Number(req.params.id);
    if (targetUserId === req.user.id) {
      return sendError(res, 'You cannot delete your own active administrator account', 400);
    }

    const [rows] = await pool.query(`SELECT id FROM users WHERE id = ?`, [targetUserId]);
    if (rows.length === 0) return sendError(res, 'User not found', 404);

    const [authoredCourses] = await pool.query(
      `SELECT COUNT(*) AS count FROM courses WHERE instructor_id = ?`,
      [targetUserId]
    );
    if (authoredCourses[0].count > 0) {
      return sendError(
        res,
        `Cannot delete user: owns ${authoredCourses[0].count} course(s). Reassign or delete their courses first.`,
        400
      );
    }

    await pool.query(`DELETE FROM users WHERE id = ?`, [targetUserId]);
    return sendSuccess(res, { deleted: true, userId: targetUserId }, 'User account deleted');
  } catch (error) {
    next(error);
  }
}

// PATCH /api/admin/users/:id/role - Role changer
export async function updateUserRole(req, res, next) {
  try {
    const targetUserId = req.params.id;
    const { role } = req.body; // 'student' | 'instructor' | 'admin'

    if (!role || !['student', 'instructor', 'admin'].includes(role)) {
      return sendError(res, 'Valid role required: student, instructor, or admin', 400);
    }

    // Lookup role ID
    const [roleRows] = await pool.query('SELECT id FROM roles WHERE name = ?', [role]);
    if (roleRows.length === 0) {
      return sendError(res, 'Role not recognized', 400);
    }

    const roleId = roleRows[0].id;

    // Prevent demoting your own account if you are an admin
    if (Number(targetUserId) === req.user.id && role !== 'admin') {
      return sendError(res, 'You cannot demote your own administrator account', 400);
    }

    await pool.query('UPDATE users SET role_id = ? WHERE id = ?', [roleId, targetUserId]);

    return sendSuccess(res, { userId: targetUserId, newRole: role }, `User role updated to ${role}`);
  } catch (error) {
    next(error);
  }
}

// GET /api/admin/certificates - Full audit log of all credentials
export async function getAdminCertificates(req, res, next) {
  try {
    const [certificates] = await pool.query(
      `SELECT c.id, c.certificate_code, c.issued_at, 
              u.name AS student_name, u.email AS student_email,
              crs.title AS course_title, crs.level
       FROM certificates c
       JOIN enrollments e ON c.enrollment_id = e.id
       JOIN users u ON e.user_id = u.id
       JOIN courses crs ON e.course_id = crs.id
       ORDER BY c.issued_at DESC`
    );

    return sendSuccess(res, { certificates }, 'Certificate registry retrieved');
  } catch (error) {
    next(error);
  }
}

// GET /api/admin/courses - All courses for governance moderation & editing
export async function getAdminCourses(req, res, next) {
  try {
    const [courses] = await pool.query(
      `SELECT c.id, c.title, c.slug, c.description, c.thumbnail_url, c.category_id, c.level, c.duration_minutes, c.status, c.created_at,
              cat.name AS category_name,
              u.name AS instructor_name,
              (SELECT COUNT(*) FROM enrollments WHERE course_id = c.id) AS student_count,
              (SELECT COUNT(*) FROM lessons l JOIN course_modules m ON l.module_id = m.id WHERE m.course_id = c.id) AS lesson_count
       FROM courses c
       JOIN categories cat ON c.category_id = cat.id
       JOIN users u ON c.instructor_id = u.id
       ORDER BY c.created_at DESC`
    );

    return sendSuccess(res, { courses }, 'Admin courses directory retrieved');
  } catch (error) {
    next(error);
  }
}

// PUT /api/admin/courses/:id - Update course metadata & thumbnail dynamically
export async function updateAdminCourse(req, res, next) {
  try {
    const courseId = req.params.id;
    const [rows] = await pool.query(`SELECT * FROM courses WHERE id = ?`, [courseId]);
    if (rows.length === 0) return sendError(res, 'Course not found', 404);
    const current = rows[0];

    const { title, description, category_id, level, duration_minutes, status, thumbnail_url } = req.body;

    await pool.query(
      `UPDATE courses
       SET title = ?, description = ?, category_id = ?, level = ?, duration_minutes = ?, status = ?, thumbnail_url = ?
       WHERE id = ?`,
      [
        title?.trim() || current.title,
        description !== undefined ? description.trim() : current.description,
        category_id ? Number(category_id) : current.category_id,
        level && ['beginner', 'intermediate', 'advanced'].includes(level) ? level : current.level,
        duration_minutes !== undefined ? Number(duration_minutes) : current.duration_minutes,
        status && ['draft', 'published'].includes(status) ? status : current.status,
        thumbnail_url !== undefined ? (thumbnail_url.trim() || null) : current.thumbnail_url,
        courseId
      ]
    );

    const [updated] = await pool.query(
      `SELECT c.*, cat.name AS category_name, u.name AS instructor_name,
              (SELECT COUNT(*) FROM enrollments WHERE course_id = c.id) AS student_count,
              (SELECT COUNT(*) FROM lessons l JOIN course_modules m ON l.module_id = m.id WHERE m.course_id = c.id) AS lesson_count
       FROM courses c
       JOIN categories cat ON c.category_id = cat.id
       JOIN users u ON c.instructor_id = u.id
       WHERE c.id = ?`,
      [courseId]
    );

    return sendSuccess(res, { course: updated[0] }, 'Course details and thumbnail updated');
  } catch (error) {
    next(error);
  }
}

// POST /api/admin/upload-thumbnail - Save uploaded image to backend/uploads/thumbnails
export async function uploadCourseThumbnail(req, res, next) {
  try {
    const { dataUrl } = req.body;
    if (!dataUrl || typeof dataUrl !== 'string') {
      return sendError(res, 'Image data payload is required', 400);
    }

    const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
    if (!match) {
      return sendError(res, 'Invalid image format. Please upload PNG, JPG, WebP, or GIF.', 400);
    }

    const mime = match[1].toLowerCase();
    const ext = ALLOWED_IMAGE_MIME[mime];
    if (!ext) {
      return sendError(res, 'Unsupported image type. Allowed: PNG, JPG, WebP, GIF.', 400);
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 5 * 1024 * 1024) {
      return sendError(res, 'Image size must be 5MB or smaller.', 400);
    }

    await fs.mkdir(THUMBNAILS_DIR, { recursive: true });
    const fileName = `thumb-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    await fs.writeFile(path.join(THUMBNAILS_DIR, fileName), buffer);

    const url = `${req.protocol}://${req.get('host')}/uploads/thumbnails/${fileName}`;
    return sendSuccess(res, { url }, 'Thumbnail image uploaded', 201);
  } catch (error) {
    next(error);
  }
}

// PATCH /api/admin/courses/:id/status - Toggle draft / published status
export async function updateCourseStatus(req, res, next) {
  try {
    const courseId = req.params.id;
    const { status } = req.body;

    if (!status || !['draft', 'published'].includes(status)) {
      return sendError(res, 'Valid status required: draft or published', 400);
    }

    const [rows] = await pool.query(`SELECT id FROM courses WHERE id = ?`, [courseId]);
    if (rows.length === 0) {
      return sendError(res, 'Course not found', 404);
    }

    await pool.query(`UPDATE courses SET status = ? WHERE id = ?`, [status, courseId]);

    return sendSuccess(res, { courseId, status }, `Course status updated to ${status}`);
  } catch (error) {
    next(error);
  }
}

// GET /api/admin/settings - Full platform settings list for dynamic CMS panel
export async function getAdminSettings(req, res, next) {
  try {
    const [settings] = await pool.query(
      `SELECT id, setting_key, setting_value, setting_group, label, setting_type, updated_at
       FROM platform_settings
       ORDER BY FIELD(setting_group, 'branding', 'homepage', 'features', 'assessment'), id ASC`
    );
    return sendSuccess(res, { settings }, 'Platform settings retrieved');
  } catch (error) {
    next(error);
  }
}

const SETTING_DEFAULTS = {
  hero_bg_color: { group: 'homepage', label: 'Hero Background Color or Gradient', type: 'text' },
  hero_bg_image: { group: 'homepage', label: 'Hero Background Image URL (optional)', type: 'url' },
  hero_bg_opacity: { group: 'homepage', label: 'Hero Image Visibility / Opacity (%)', type: 'number' }
};

// PUT /api/admin/settings - Bulk update dynamic platform settings
export async function updateAdminSettings(req, res, next) {
  try {
    const { settings } = req.body;
    if (!settings || typeof settings !== 'object') {
      return sendError(res, 'Settings key-value map is required', 400);
    }

    for (const [key, rawValue] of Object.entries(settings)) {
      const value = rawValue === null || rawValue === undefined ? '' : String(rawValue);
      const meta = SETTING_DEFAULTS[key];
      if (meta) {
        await pool.query(
          `INSERT INTO platform_settings (setting_key, setting_value, setting_group, label, setting_type)
           VALUES (?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
          [key, value, meta.group, meta.label, meta.type]
        );
      } else {
        await pool.query(
          `UPDATE platform_settings SET setting_value = ? WHERE setting_key = ?`,
          [value, key]
        );
      }
    }

    const [updated] = await pool.query(
      `SELECT id, setting_key, setting_value, setting_group, label, setting_type, updated_at
       FROM platform_settings
       ORDER BY FIELD(setting_group, 'branding', 'homepage', 'features', 'assessment'), id ASC`
    );
    return sendSuccess(res, { settings: updated }, 'Platform settings updated dynamically');
  } catch (error) {
    next(error);
  }
}

// GET /api/admin/categories
export async function getAdminCategories(req, res, next) {
  try {
    const [categories] = await pool.query(
      `SELECT cat.*,
              (SELECT COUNT(*) FROM courses c WHERE c.category_id = cat.id) AS course_count
       FROM categories cat
       ORDER BY cat.id ASC`
    );
    return sendSuccess(res, { categories }, 'Categories retrieved');
  } catch (error) {
    next(error);
  }
}

// POST /api/admin/categories
export async function createAdminCategory(req, res, next) {
  try {
    const { name, slug, description = '', icon_name = 'BookOpen' } = req.body;
    if (!name?.trim()) {
      return sendError(res, 'Category name is required', 400);
    }

    const finalSlug = (slug || name)
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    if (!finalSlug) {
      return sendError(res, 'Valid category slug required', 400);
    }

    const [existing] = await pool.query(`SELECT id FROM categories WHERE slug = ?`, [finalSlug]);
    if (existing.length > 0) {
      return sendError(res, 'A category with this slug already exists', 409);
    }

    const [result] = await pool.query(
      `INSERT INTO categories (name, slug, description, icon_name) VALUES (?, ?, ?, ?)`,
      [name.trim(), finalSlug, description.trim(), icon_name]
    );

    const [rows] = await pool.query(`SELECT * FROM categories WHERE id = ?`, [result.insertId]);
    return sendSuccess(res, { category: rows[0] }, 'Category created', 201);
  } catch (error) {
    next(error);
  }
}

// PUT /api/admin/categories/:id
export async function updateAdminCategory(req, res, next) {
  try {
    const { name, description, icon_name } = req.body;
    const [rows] = await pool.query(`SELECT * FROM categories WHERE id = ?`, [req.params.id]);
    if (rows.length === 0) return sendError(res, 'Category not found', 404);

    await pool.query(
      `UPDATE categories SET name = ?, description = ?, icon_name = ? WHERE id = ?`,
      [
        name?.trim() || rows[0].name,
        description !== undefined ? description.trim() : rows[0].description,
        icon_name || rows[0].icon_name,
        req.params.id
      ]
    );

    const [updated] = await pool.query(`SELECT * FROM categories WHERE id = ?`, [req.params.id]);
    return sendSuccess(res, { category: updated[0] }, 'Category updated');
  } catch (error) {
    next(error);
  }
}

// DELETE /api/admin/categories/:id
export async function deleteAdminCategory(req, res, next) {
  try {
    const [courses] = await pool.query(`SELECT COUNT(*) AS count FROM courses WHERE category_id = ?`, [req.params.id]);
    if (courses[0].count > 0) {
      return sendError(res, 'Cannot delete category while courses are assigned to it.', 400);
    }

    await pool.query(`DELETE FROM categories WHERE id = ?`, [req.params.id]);
    return sendSuccess(res, { deleted: true }, 'Category deleted');
  } catch (error) {
    next(error);
  }
}

// PATCH /api/admin/users/:id/status - Activate or deactivate user account
export async function updateUserStatus(req, res, next) {
  try {
    const targetUserId = Number(req.params.id);
    const { status } = req.body;
    if (!['active', 'inactive'].includes(status)) {
      return sendError(res, 'Valid status required: active or inactive', 400);
    }
    if (targetUserId === req.user.id && status === 'inactive') {
      return sendError(res, 'You cannot deactivate your own active administrator account', 400);
    }

    await pool.query('UPDATE users SET status = ? WHERE id = ?', [status, targetUserId]);
    return sendSuccess(res, { userId: targetUserId, status }, `User account marked as ${status}`);
  } catch (error) {
    next(error);
  }
}

// GET /api/admin/instructor-requests - Pending & historical instructor elevation requests
export async function getInstructorRequests(req, res, next) {
  try {
    const [requests] = await pool.query(
      `SELECT ir.id, ir.user_id, ir.expertise, ir.motivation, ir.status, ir.created_at, ir.reviewed_at,
              u.name, u.email, r.name AS user_role
       FROM instructor_requests ir
       JOIN users u ON ir.user_id = u.id
       JOIN roles r ON u.role_id = r.id
       ORDER BY FIELD(ir.status, 'pending', 'approved', 'rejected'), ir.created_at DESC`
    );
    return sendSuccess(res, { requests }, 'Instructor requests retrieved');
  } catch (error) {
    next(error);
  }
}

// PATCH /api/admin/instructor-requests/:id - Approve or reject an instructor request
export async function reviewInstructorRequest(req, res, next) {
  try {
    const { action } = req.body; // 'approve' | 'reject'
    if (!['approve', 'reject'].includes(action)) {
      return sendError(res, 'Valid action required: approve or reject', 400);
    }

    const [rows] = await pool.query(`SELECT * FROM instructor_requests WHERE id = ?`, [req.params.id]);
    if (rows.length === 0) return sendError(res, 'Instructor request not found', 404);
    const request = rows[0];

    const nextStatus = action === 'approve' ? 'approved' : 'rejected';
    await pool.query(
      `UPDATE instructor_requests SET status = ?, reviewed_at = NOW() WHERE id = ?`,
      [nextStatus, request.id]
    );

    if (action === 'approve') {
      const [roleRows] = await pool.query(`SELECT id FROM roles WHERE name = 'instructor'`);
      if (roleRows.length > 0) {
        await pool.query(`UPDATE users SET role_id = ?, status = 'active' WHERE id = ?`, [
          roleRows[0].id,
          request.user_id
        ]);
      }
    }

    return sendSuccess(
      res,
      { requestId: request.id, status: nextStatus, userId: request.user_id },
      action === 'approve' ? 'Instructor request approved and user promoted' : 'Instructor request rejected'
    );
  } catch (error) {
    next(error);
  }
}

// GET /api/admin/reports - Moderation queue of flagged lessons/courses
export async function getContentReports(req, res, next) {
  try {
    const [reports] = await pool.query(
      `SELECT cr.id, cr.course_id, cr.lesson_id, cr.reason, cr.status, cr.created_at, cr.resolved_at,
              c.title AS course_title, l.title AS lesson_title, u.name AS reporter_name
       FROM content_reports cr
       JOIN courses c ON cr.course_id = c.id
       LEFT JOIN lessons l ON cr.lesson_id = l.id
       LEFT JOIN users u ON cr.user_id = u.id
       ORDER BY FIELD(cr.status, 'open', 'resolved', 'dismissed'), cr.created_at DESC`
    );
    return sendSuccess(res, { reports }, 'Content reports retrieved');
  } catch (error) {
    next(error);
  }
}

// PATCH /api/admin/reports/:id - Resolve or dismiss a content report
export async function updateContentReportStatus(req, res, next) {
  try {
    const { status } = req.body; // 'resolved' | 'dismissed' | 'open'
    if (!['open', 'resolved', 'dismissed'].includes(status)) {
      return sendError(res, 'Invalid status', 400);
    }

    await pool.query(
      `UPDATE content_reports SET status = ?, resolved_at = ${status === 'open' ? 'NULL' : 'NOW()'} WHERE id = ?`,
      [status, req.params.id]
    );

    return sendSuccess(res, { reportId: Number(req.params.id), status }, `Report marked as ${status}`);
  } catch (error) {
    next(error);
  }
}

// GET /api/admin/contact-messages - List contact inquiries from /contact page
export async function getContactMessages(req, res, next) {
  try {
    const [messages] = await pool.query(
      `SELECT cm.id, cm.name, cm.email, cm.subject, cm.message, cm.status, cm.admin_reply,
              cm.replied_at, cm.created_at, u.name AS replied_by_name
       FROM contact_messages cm
       LEFT JOIN users u ON cm.replied_by = u.id
       ORDER BY FIELD(cm.status, 'open', 'replied'), cm.created_at DESC`
    );
    return sendSuccess(res, { messages }, 'Contact messages retrieved');
  } catch (error) {
    next(error);
  }
}

// POST /api/admin/contact-messages/:id/reply - Email a reply back to the sender and save it
export async function replyToContactMessage(req, res, next) {
  try {
    const messageId = Number(req.params.id);
    const replyText = typeof req.body?.reply === 'string' ? req.body.reply.trim() : '';

    if (!replyText || replyText.length < 2) {
      return sendError(res, 'Please enter a reply message.', 400);
    }

    const [rows] = await pool.query(`SELECT * FROM contact_messages WHERE id = ?`, [messageId]);
    if (rows.length === 0) {
      return sendError(res, 'Contact message not found.', 404);
    }

    const msg = rows[0];
    let mailResult = { sent: false };

    try {
      mailResult = await sendContactReplyEmail({
        to: msg.email,
        recipientName: msg.name,
        originalSubject: msg.subject,
        originalMessage: msg.message,
        replyText,
        adminName: req.user?.name || 'CodeLearn Admin'
      });
    } catch (mailErr) {
      const reason = mailErr.message || 'Email delivery failed';
      console.warn('[Admin Contact Reply] Email delivery error:', reason);
      return sendError(
        res,
        `Could not send reply email to ${msg.email}: ${reason}`,
        503
      );
    }

    if (!mailResult?.sent) {
      return sendError(
        res,
        'Email delivery is not configured on this server (set GMAIL_WEBHOOK_URL or valid SMTP settings in backend/.env).',
        503
      );
    }

    await pool.query(
      `UPDATE contact_messages
       SET status = 'replied', admin_reply = ?, replied_by = ?, replied_at = NOW()
       WHERE id = ?`,
      [replyText.slice(0, 4000), req.user.id, messageId]
    );

    const [updatedRows] = await pool.query(
      `SELECT cm.id, cm.name, cm.email, cm.subject, cm.message, cm.status, cm.admin_reply,
              cm.replied_at, cm.created_at, u.name AS replied_by_name
       FROM contact_messages cm
       LEFT JOIN users u ON cm.replied_by = u.id
       WHERE cm.id = ?`,
      [messageId]
    );

    return sendSuccess(
      res,
      {
        message: updatedRows[0],
        emailSent: true,
        mode: mailResult.mode || 'email'
      },
      `Reply emailed to ${msg.email}!`
    );
  } catch (error) {
    next(error);
  }
}

// DELETE /api/admin/contact-messages/:id - Delete a contact message
export async function deleteContactMessage(req, res, next) {
  try {
    const messageId = Number(req.params.id);
    await pool.query(`DELETE FROM contact_messages WHERE id = ?`, [messageId]);
    return sendSuccess(res, { deletedId: messageId }, 'Contact message deleted');
  } catch (error) {
    next(error);
  }
}
