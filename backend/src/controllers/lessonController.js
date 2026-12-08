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

    // Fetch attached exercise if any (also include whether user passed it)
    const [exercises] = await pool.query(
      `SELECT id, instructions, starter_code, check_type,
              (SELECT COUNT(*) FROM exercise_submissions WHERE exercise_id = exercises.id AND user_id = ? AND passed = TRUE) AS user_passed
       FROM exercises 
       WHERE lesson_id = ?`,
      [userId || 0, lessonId]
    );
    lesson.exercise = exercises.length > 0 ? exercises[0] : null;

    // Fetch downloadable/reference materials attached to lesson
    const [materials] = await pool.query(
      `SELECT id, title, file_url, created_at FROM materials WHERE lesson_id = ? ORDER BY id ASC`,
      [lessonId]
    );
    lesson.materials = materials;

    // Fetch full course curriculum for navigation sidebar
    const [modules] = await pool.query(
      `SELECT id, title, position FROM course_modules WHERE course_id = ? ORDER BY position ASC`,
      [lesson.course_id]
    );

    const flatLessons = [];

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
      flatLessons.push(...lessons);
    }

    lesson.curriculum = modules;

    // Compute adjacent lesson IDs for Prev/Next navigation
    const currentIndex = flatLessons.findIndex((item) => item.id === Number(lessonId));
    lesson.prevLessonId = currentIndex > 0 ? flatLessons[currentIndex - 1].id : null;
    lesson.nextLessonId = currentIndex >= 0 && currentIndex < flatLessons.length - 1
      ? flatLessons[currentIndex + 1].id
      : null;

    // Check if course has a certification quiz
    const [quizRows] = await pool.query(
      `SELECT id, title FROM quizzes WHERE course_id = ? LIMIT 1`,
      [lesson.course_id]
    );
    lesson.hasQuiz = quizRows.length > 0;

    // Check completion and enrollment status
    lesson.isEnrolled = false;
    lesson.is_completed = false;

    if (userId) {
      const [progress] = await pool.query(
        `SELECT id FROM lesson_progress WHERE user_id = ? AND lesson_id = ?`,
        [userId, lessonId]
      );
      lesson.is_completed = progress.length > 0;

      const [enrollRows] = await pool.query(
        `SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?`,
        [userId, lesson.course_id]
      );
      if (enrollRows.length > 0) {
        lesson.isEnrolled = true;
        await pool.query(
          `UPDATE enrollments SET last_lesson_id = ? WHERE user_id = ? AND course_id = ?`,
          [lessonId, userId, lesson.course_id]
        );
      }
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

// POST /api/lessons/:id/report - Flag broken example or content issue for admin moderation
export async function reportLessonContent(req, res, next) {
  try {
    const lessonId = req.params.id;
    const { reason } = req.body;
    if (!reason || !String(reason).trim()) {
      return sendError(res, 'Please describe the issue with this lesson.', 400);
    }

    const [rows] = await pool.query(
      `SELECT l.id, m.course_id FROM lessons l JOIN course_modules m ON l.module_id = m.id WHERE l.id = ?`,
      [lessonId]
    );
    if (rows.length === 0) return sendError(res, 'Lesson not found', 404);

    await pool.query(
      `INSERT INTO content_reports (course_id, lesson_id, user_id, reason, status) VALUES (?, ?, ?, ?, 'open')`,
      [rows[0].course_id, lessonId, req.user?.id || null, String(reason).trim().slice(0, 255)]
    );

    return sendSuccess(res, { reported: true }, 'Issue reported for administrator review', 201);
  } catch (error) {
    next(error);
  }
}
