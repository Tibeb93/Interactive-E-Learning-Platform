import pool from '../config/db.js';
import { evaluateExercise } from '../services/exerciseChecker.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';

// GET /api/exercises/:id - Get exercise details
export async function getExerciseById(req, res, next) {
  try {
    const exerciseId = req.params.id;

    const [rows] = await pool.query(
      `SELECT id, lesson_id, instructions, starter_code, check_type 
       FROM exercises 
       WHERE id = ?`,
      [exerciseId]
    );

    if (rows.length === 0) {
      return sendError(res, 'Exercise not found', 404);
    }

    return sendSuccess(res, { exercise: rows[0] }, 'Exercise retrieved');
  } catch (error) {
    next(error);
  }
}

// POST /api/exercises/:id/submit - Evaluate learner code against rules
export async function submitExercise(req, res, next) {
  try {
    const exerciseId = req.params.id;
    const userId = req.user.id;
    const { code, logs = [] } = req.body; // { code: { html, css, js }, logs: string[] }

    if (!code) {
      return sendError(res, 'Submitted code payload is required', 400);
    }

    const [exerciseRows] = await pool.query(
      `SELECT e.*, l.module_id, m.course_id 
       FROM exercises e
       JOIN lessons l ON e.lesson_id = l.id
       JOIN course_modules m ON l.module_id = m.id
       WHERE e.id = ?`,
      [exerciseId]
    );

    if (exerciseRows.length === 0) {
      return sendError(res, 'Exercise not found', 404);
    }

    const exercise = exerciseRows[0];

    // Enforce course enrollment for student accounts
    if (req.user.role === 'student') {
      const [enrollmentRows] = await pool.query(
        `SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?`,
        [userId, exercise.course_id]
      );
      if (enrollmentRows.length === 0) {
        return sendError(res, 'Please enroll in this course before submitting exercises.', 403);
      }
    }

    const checkRules = typeof exercise.check_rules === 'string'
      ? JSON.parse(exercise.check_rules)
      : exercise.check_rules;

    // Run evaluation engine
    const evaluation = evaluateExercise(exercise.check_type, checkRules, code, logs);

    // Save attempt record
    await pool.query(
      `INSERT INTO exercise_submissions (exercise_id, user_id, submitted_code, passed, feedback)
       VALUES (?, ?, ?, ?, ?)`,
      [
        exerciseId,
        userId,
        JSON.stringify(code),
        evaluation.passed,
        JSON.stringify(evaluation.feedback)
      ]
    );

    // If passed, mark lesson completed automatically
    if (evaluation.passed) {
      await pool.query(
        `INSERT IGNORE INTO lesson_progress (user_id, lesson_id) VALUES (?, ?)`,
        [userId, exercise.lesson_id]
      );
    }

    return sendSuccess(res, {
      passed: evaluation.passed,
      feedback: evaluation.feedback
    }, evaluation.passed ? 'Great job! All exercise rules passed.' : 'Exercise requirements not yet met.');
  } catch (error) {
    next(error);
  }
}
