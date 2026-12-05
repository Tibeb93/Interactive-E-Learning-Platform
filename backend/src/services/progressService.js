import pool from '../config/db.js';

/**
 * Dynamically calculates a student's progress metrics for a given course.
 * Formula: 60% lessons + 20% exercises + 20% quiz
 */
export async function calculateCourseProgress(userId, courseId) {
  const [totLessons] = await pool.query(
    `SELECT COUNT(*) AS count
     FROM lessons l
     JOIN course_modules m ON l.module_id = m.id
     WHERE m.course_id = ?`,
    [courseId]
  );

  const [compLessons] = await pool.query(
    `SELECT COUNT(*) AS count
     FROM lesson_progress lp
     JOIN lessons l ON lp.lesson_id = l.id
     JOIN course_modules m ON l.module_id = m.id
     WHERE lp.user_id = ? AND m.course_id = ?`,
    [userId, courseId]
  );

  const [totExercises] = await pool.query(
    `SELECT COUNT(*) AS count
     FROM exercises e
     JOIN lessons l ON e.lesson_id = l.id
     JOIN course_modules m ON l.module_id = m.id
     WHERE m.course_id = ?`,
    [courseId]
  );

  const [compExercises] = await pool.query(
    `SELECT COUNT(DISTINCT e.id) AS count
     FROM exercise_submissions es
     JOIN exercises e ON es.exercise_id = e.id
     JOIN lessons l ON e.lesson_id = l.id
     JOIN course_modules m ON l.module_id = m.id
     WHERE es.user_id = ? AND m.course_id = ? AND es.passed = TRUE`,
    [userId, courseId]
  );

  const [quizAttempts] = await pool.query(
    `SELECT qa.score, qa.passed, qa.finished_at
     FROM quiz_attempts qa
     JOIN quizzes q ON qa.quiz_id = q.id
     WHERE q.course_id = ? AND qa.user_id = ?
     ORDER BY qa.passed DESC, qa.score DESC
     LIMIT 1`,
    [courseId, userId]
  );

  // Find the first lesson that still needs lesson completion or a passing exercise
  const [nextIncomplete] = await pool.query(
    `SELECT l.id
     FROM lessons l
     JOIN course_modules m ON l.module_id = m.id
     LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = ?
     LEFT JOIN exercises e ON e.lesson_id = l.id
     LEFT JOIN exercise_submissions es ON es.exercise_id = e.id AND es.user_id = ? AND es.passed = TRUE
     WHERE m.course_id = ?
       AND (lp.id IS NULL OR (e.id IS NOT NULL AND es.id IS NULL))
     ORDER BY m.position ASC, l.position ASC
     LIMIT 1`,
    [userId, userId, courseId]
  );

  const totalLessons = totLessons[0].count;
  const completedLessons = compLessons[0].count;
  const lessonRatio = totalLessons > 0 ? completedLessons / totalLessons : 0;

  const totalExercises = totExercises[0].count;
  const completedExercises = compExercises[0].count;
  const exerciseRatio = totalExercises > 0 ? completedExercises / totalExercises : 1;

  const quizPassed = quizAttempts.length > 0 && quizAttempts[0].passed ? 1 : 0;

  const progressPercent = Math.min(
    100,
    Math.round((lessonRatio * 0.6 + exerciseRatio * 0.2 + quizPassed * 0.2) * 100)
  );

  return {
    progressPercent,
    totalLessons,
    completedLessons,
    totalExercises,
    completedExercises,
    nextIncompleteLessonId: nextIncomplete.length > 0 ? nextIncomplete[0].id : null,
    quizAttempt: quizAttempts.length > 0 ? quizAttempts[0] : null
  };
}
