import pool from '../config/db.js';
import { sendSuccess } from '../utils/responseHandler.js';

export async function getSettingValue(key, fallback = null) {
  const [rows] = await pool.query(
    `SELECT setting_value FROM platform_settings WHERE setting_key = ? LIMIT 1`,
    [key]
  );
  return rows.length > 0 ? rows[0].setting_value : fallback;
}

// GET /api/settings/public - Dynamic public settings, categories, live stats & real reviews
export async function getPublicBootstrap(req, res, next) {
  try {
    const [settingRows] = await pool.query(
      `SELECT setting_key, setting_value, setting_type FROM platform_settings`
    );

    const settings = {};
    for (const row of settingRows) {
      if (row.setting_type === 'boolean') {
        settings[row.setting_key] = row.setting_value === 'true' || row.setting_value === '1';
      } else if (row.setting_type === 'number') {
        settings[row.setting_key] = Number(row.setting_value);
      } else {
        settings[row.setting_key] = row.setting_value;
      }
    }

    const [categories] = await pool.query(
      `SELECT cat.id, cat.name, cat.slug, cat.description, cat.icon_name,
              (SELECT COUNT(*) FROM courses c WHERE c.category_id = cat.id AND c.status = 'published') AS course_count
       FROM categories cat
       ORDER BY cat.id ASC`
    );

    const [courseCount] = await pool.query(
      `SELECT COUNT(*) AS count FROM courses WHERE status = 'published'`
    );
    const [lessonCount] = await pool.query(
      `SELECT COUNT(*) AS count FROM lessons l JOIN course_modules m ON l.module_id = m.id JOIN courses c ON m.course_id = c.id WHERE c.status = 'published'`
    );
    const [exerciseCount] = await pool.query(
      `SELECT COUNT(*) AS count FROM exercises`
    );
    const [certCount] = await pool.query(
      `SELECT COUNT(*) AS count FROM certificates`
    );

    const [recentReviews] = await pool.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.name AS user_name, c.title AS course_title, c.id AS course_id
       FROM course_reviews r
       JOIN users u ON r.user_id = u.id
       JOIN courses c ON r.course_id = c.id
       WHERE c.status = 'published'
       ORDER BY r.created_at DESC
       LIMIT 6`
    );

    return sendSuccess(
      res,
      {
        settings,
        categories,
        stats: {
          publishedCourses: courseCount[0].count,
          totalLessons: lessonCount[0].count,
          totalExercises: exerciseCount[0].count,
          certificatesIssued: certCount[0].count
        },
        recentReviews
      },
      'Public configuration retrieved'
    );
  } catch (error) {
    next(error);
  }
}
