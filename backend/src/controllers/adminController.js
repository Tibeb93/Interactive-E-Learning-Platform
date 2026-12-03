import pool from '../config/db.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';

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
      enrollments: enrollmentStats[0].total_enrollments,
      exercises: exerciseStats[0],
      certificates: certificateStats[0].total_certificates,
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
      `SELECT u.id, u.name, u.email, u.avatar_url, u.role_id, r.name AS role, u.created_at,
              (SELECT COUNT(*) FROM enrollments WHERE user_id = u.id) AS enrollments_count,
              (SELECT COUNT(*) FROM certificates c JOIN enrollments e ON c.enrollment_id = e.id WHERE e.user_id = u.id) AS certificates_count
       FROM users u
       JOIN roles r ON u.role_id = r.id
       ORDER BY u.created_at DESC`
    );

    return sendSuccess(res, { users }, 'User directory retrieved');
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

// GET /api/admin/courses - All courses for governance moderation
export async function getAdminCourses(req, res, next) {
  try {
    const [courses] = await pool.query(
      `SELECT c.id, c.title, c.slug, c.level, c.status, c.created_at,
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

// PUT /api/admin/settings - Bulk update dynamic platform settings
export async function updateAdminSettings(req, res, next) {
  try {
    const { settings } = req.body;
    if (!settings || typeof settings !== 'object') {
      return sendError(res, 'Settings key-value map is required', 400);
    }

    for (const [key, rawValue] of Object.entries(settings)) {
      const value = rawValue === null || rawValue === undefined ? '' : String(rawValue);
      await pool.query(
        `UPDATE platform_settings SET setting_value = ? WHERE setting_key = ?`,
        [value, key]
      );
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
