import pool from '../config/db.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';

// GET /api/lessons/:id - Fetch lesson content, starter code, and adjacent IDs
export async function getLessonById(req, res, next) {
  try {
    const lessonId = req.params.id;
    const userId = req.user?.id;

    // Fetch lesson details
    const [lessonRows] = await pool.query(
      `SELECT l.*, m.title AS module_title, m.course_id, c.title AS course_title
       FROM lessons l
       JOIN course_modules m ON l.module_id = m.id
       JOIN courses c ON m.course_id = c.id
       WHERE l.id = ?`,
      [lessonId]
    );

    if (lessonRows.length === 0) {
      return sendError(res, 'Lesson not found', 404);
    }

    const lesson = lessonRows[0];

    // Fetch attached exercise if any
    const [exercises] = await pool.query(
      `SELECT id, instructions, starter_code, check_type 
       FROM exercises 
       WHERE lesson_id = ?`,
      [lessonId]
    );
    lesson.exercise = exercises.length > 0 ? exercises[0] : null;

    // Fetch full course curriculum for navigation sidebar
    const [modules] = await pool.query(
      `SELECT id, title, position FROM course_modules WHERE course_id = ? ORDER BY position ASC`,
      [lesson.course_id]
    );

    for (const mod of modules) {
      const [lessons] = await pool.query(
        `SELECT l.id, l.title, l.position,
                (SELECT COUNT(*) FROM lesson_progress WHERE user_id = ? AND lesson_id = l.id) AS is_completed,
                (SELECT COUNT(*) FROM exercises WHERE lesson_id = l.id) AS has_exercise
         FROM lessons l
         WHERE l.module_id = ?
         ORDER BY l.position ASC`,
        [userId || 0, mod.id]
      );
      mod.lessons = lessons;
    }

    lesson.curriculum = modules;

    // Check completion status of current lesson
    if (userId) {
      const [progress] = await pool.query(
        `SELECT id FROM lesson_progress WHERE user_id = ? AND lesson_id = ?`,
        [userId, lessonId]
      );
      lesson.is_completed = progress.length > 0;

      // Update enrollment last_lesson_id bookmark
      await pool.query(
        `UPDATE enrollments SET last_lesson_id = ? WHERE user_id = ? AND course_id = ?`,
        [lessonId, userId, lesson.course_id]
      );
    }

    return sendSuccess(res, { lesson }, 'Lesson retrieved');
  } catch (error) {
    next(error);
  }
}

// POST /api/lessons/:id/complete - Toggle lesson completion
export async function completeLesson(req, res, next) {
  try {
    const lessonId = req.params.id;
    const userId = req.user.id;

    await pool.query(
      `INSERT IGNORE INTO lesson_progress (user_id, lesson_id) VALUES (?, ?)`,
      [userId, lessonId]
    );

    return sendSuccess(res, { completed: true }, 'Lesson marked as completed');
  } catch (error) {
    next(error);
  }
}
