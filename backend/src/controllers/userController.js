import pool from '../config/db.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';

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
      // Dynamic Progress Calculation:
      // Lessons total vs completed
      const [totLessons] = await pool.query(
        `SELECT COUNT(*) as count FROM lessons l JOIN course_modules m ON l.module_id = m.id WHERE m.course_id = ?`,
        [item.course_id]
      );
      const [compLessons] = await pool.query(
        `SELECT COUNT(*) as count FROM lesson_progress lp JOIN lessons l ON lp.lesson_id = l.id JOIN course_modules m ON l.module_id = m.id WHERE lp.user_id = ? AND m.course_id = ?`,
        [userId, item.course_id]
      );

      // Exercises total vs completed
      const [totExercises] = await pool.query(
        `SELECT COUNT(*) as count FROM exercises e JOIN lessons l ON e.lesson_id = l.id JOIN course_modules m ON l.module_id = m.id WHERE m.course_id = ?`,
        [item.course_id]
      );
      const [compExercises] = await pool.query(
        `SELECT COUNT(DISTINCT e.id) as count 
         FROM exercise_submissions es 
         JOIN exercises e ON es.exercise_id = e.id 
         JOIN lessons l ON e.lesson_id = l.id 
         JOIN course_modules m ON l.module_id = m.id 
         WHERE es.user_id = ? AND m.course_id = ? AND es.passed = TRUE`,
        [userId, item.course_id]
      );

      // Quiz attempt status
      const [quizAttempts] = await pool.query(
        `SELECT qa.score, qa.passed, qa.finished_at 
         FROM quiz_attempts qa 
         JOIN quizzes q ON qa.quiz_id = q.id 
         WHERE q.course_id = ? AND qa.user_id = ? 
         ORDER BY qa.score DESC LIMIT 1`,
        [item.course_id, userId]
      );

      // Certificate minted status
      const [certRows] = await pool.query(
        `SELECT certificate_code, issued_at FROM certificates WHERE enrollment_id = ?`,
        [item.enrollment_id]
      );

      const totalL = totLessons[0].count;
      const doneL = compLessons[0].count;
      const lessonRatio = totalL > 0 ? (doneL / totalL) : 0;

      const totalE = totExercises[0].count;
      const doneE = compExercises[0].count;
      const exerciseRatio = totalE > 0 ? (doneE / totalE) : 1; // if 0 exercises, grant full exercise weight

      const quizPassed = quizAttempts.length > 0 && quizAttempts[0].passed ? 1 : 0;

      // Formula: 60% lessons + 20% exercises + 20% quiz
      const progressPercent = Math.min(100, Math.round((lessonRatio * 0.6 + exerciseRatio * 0.2 + quizPassed * 0.2) * 100));

      coursesData.push({
        ...item,
        progressPercent,
        totalLessons: totalL,
        completedLessons: doneL,
        totalExercises: totalE,
        completedExercises: doneE,
        quizAttempt: quizAttempts.length > 0 ? quizAttempts[0] : null,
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
