import pool from '../config/db.js';
import { sendSuccess } from '../utils/responseHandler.js';
import { calculateCourseProgress } from '../services/progressService.js';

// GET /api/users/dashboard - Student learning aggregator
export async function getStudentDashboard(req, res, next) {
  try {
    const userId = req.user.id;

    // 1. Fetch Enrolled Courses with Instructors & Categories
    const [enrollments] = await pool.query(
      `SELECT e.id AS enrollment_id, e.course_id, e.enrolled_at, e.last_lesson_id,
              c.title AS course_title, c.slug AS course_slug, c.thumbnail_url, c.level, c.duration_minutes,
              cat.name AS category_name, cat.slug AS category_slug,
              u.name AS instructor_name,
              l.title AS last_lesson_title
       FROM enrollments e
       JOIN courses c ON e.course_id = c.id
       JOIN categories cat ON c.category_id = cat.id
       JOIN users u ON c.instructor_id = u.id
       LEFT JOIN lessons l ON e.last_lesson_id = l.id
       WHERE e.user_id = ?
       ORDER BY e.enrolled_at DESC`,
      [userId]
    );

    const coursesData = [];

    for (const item of enrollments) {
      const progress = await calculateCourseProgress(userId, item.course_id);

      const [certRows] = await pool.query(
        `SELECT certificate_code, issued_at FROM certificates WHERE enrollment_id = ?`,
        [item.enrollment_id]
      );

      coursesData.push({
        ...item,
        ...progress,
        certificate: certRows.length > 0 ? certRows[0] : null
      });
    }

    // 2. Fetch All Earned Certificates
    const [certificates] = await pool.query(
      `SELECT c.certificate_code, c.issued_at, crs.title AS course_title, crs.thumbnail_url, cat.name AS category_name
       FROM certificates c
       JOIN enrollments e ON c.enrollment_id = e.id
       JOIN courses crs ON e.course_id = crs.id
       JOIN categories cat ON crs.category_id = cat.id
       WHERE e.user_id = ?
       ORDER BY c.issued_at DESC`,
      [userId]
    );

    // 3. Quiz Attempts History
    const [quizHistory] = await pool.query(
      `SELECT qa.id, qa.score, qa.passed, qa.started_at, q.title AS quiz_title, crs.title AS course_title
       FROM quiz_attempts qa
       JOIN quizzes q ON qa.quiz_id = q.id
       JOIN courses crs ON q.course_id = crs.id
       WHERE qa.user_id = ?
       ORDER BY qa.started_at DESC`,
      [userId]
    );

    return sendSuccess(res, {
      enrolledCourses: coursesData,
      certificates,
      quizHistory
    }, 'Student dashboard aggregated');
  } catch (error) {
    next(error);
  }
}
