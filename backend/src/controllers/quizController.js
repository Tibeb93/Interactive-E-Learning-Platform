import pool from '../config/db.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { calculateCourseProgress } from '../services/progressService.js';

// GET /api/quizzes/course/:courseId - Get quiz questions (hiding is_correct)
export async function getQuizByCourseId(req, res, next) {
  try {
    const courseId = req.params.courseId;

    const [quizzes] = await pool.query(
      `SELECT id, course_id, title, description, pass_mark, time_limit_minutes 
       FROM quizzes 
       WHERE course_id = ?`,
      [courseId]
    );

    if (quizzes.length === 0) {
      return sendError(res, 'No quiz configured for this course', 404);
    }

    const quiz = quizzes[0];

    // Fetch questions
    const [questions] = await pool.query(
      `SELECT id, type, prompt, points, position 
       FROM questions 
       WHERE quiz_id = ? 
       ORDER BY position ASC`,
      [quiz.id]
    );

    // Fetch options (omitting is_correct to prevent exam payload inspection)
    for (const q of questions) {
      const [options] = await pool.query(
        `SELECT id, label FROM question_options WHERE question_id = ?`,
        [q.id]
      );
      q.options = options;
    }

    quiz.questions = questions;

    const progress = req.user ? await calculateCourseProgress(req.user.id, courseId) : null;
    const [passedAttempts] = req.user
      ? await pool.query(
          `SELECT id, score, passed, finished_at
           FROM quiz_attempts
           WHERE quiz_id = ? AND user_id = ? AND passed = TRUE
           ORDER BY score DESC
           LIMIT 1`,
          [quiz.id, req.user.id]
        )
      : [[]];

    return sendSuccess(
      res,
      {
        quiz,
        progress,
        passedAttempt: passedAttempts.length > 0 ? passedAttempts[0] : null
      },
      'Quiz details retrieved'
    );
  } catch (error) {
    next(error);
  }
}

// POST /api/quizzes/:id/submit - Server-side auto-grading
export async function submitQuizAttempt(req, res, next) {
  try {
    const quizId = req.params.id;
    const userId = req.user.id;
    const { answers } = req.body; // { questionId: selectedOptionId, ... }

    if (!answers || typeof answers !== 'object') {
      return sendError(res, 'Answers payload required', 400);
    }

    const [quizzes] = await pool.query(`SELECT id, pass_mark, course_id FROM quizzes WHERE id = ?`, [quizId]);
    if (quizzes.length === 0) {
      return sendError(res, 'Quiz not found', 404);
    }

    const quiz = quizzes[0];

    // Fetch questions and true answer keys from database
    const [questions] = await pool.query(
      `SELECT id, points FROM questions WHERE quiz_id = ?`,
      [quizId]
    );

    let totalPoints = 0;
    let earnedPoints = 0;
    const answerRecords = [];

    for (const q of questions) {
      totalPoints += q.points;
      const selectedOptionId = answers[q.id];

      if (selectedOptionId) {
        const [opt] = await pool.query(
          `SELECT is_correct FROM question_options WHERE id = ? AND question_id = ?`,
          [selectedOptionId, q.id]
        );

        const isCorrect = opt.length > 0 && Boolean(opt[0].is_correct);
        if (isCorrect) {
          earnedPoints += q.points;
        }

        answerRecords.push({
          questionId: q.id,
          selectedOptionId,
          isCorrect
        });
      }
    }

    const scorePercentage = totalPoints > 0 ? (earnedPoints / totalPoints) * 100 : 0;
    const passed = scorePercentage >= quiz.pass_mark;

    // Record attempt
    const [attemptResult] = await pool.query(
      `INSERT INTO quiz_attempts (quiz_id, user_id, score, passed, finished_at) VALUES (?, ?, ?, ?, NOW())`,
      [quizId, userId, scorePercentage, passed]
    );

    const attemptId = attemptResult.insertId;

    // Record answers
    for (const ans of answerRecords) {
      await pool.query(
        `INSERT INTO quiz_answers (attempt_id, question_id, selected_option_id, is_correct) VALUES (?, ?, ?, ?)`,
        [attemptId, ans.questionId, ans.selectedOptionId, ans.isCorrect]
      );
    }

    return sendSuccess(res, {
      score: scorePercentage,
      passed,
      passMark: quiz.pass_mark,
      earnedPoints,
      totalPoints
    }, passed ? 'Congratulations! You passed the assessment.' : 'Assessment not passed. You can review and retry.');
  } catch (error) {
    next(error);
  }
}
