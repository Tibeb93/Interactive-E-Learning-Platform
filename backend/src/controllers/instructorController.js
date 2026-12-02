import pool from '../config/db.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function verifyCourseAccess(courseId, user) {
  const [rows] = await pool.query(`SELECT * FROM courses WHERE id = ?`, [courseId]);
  if (rows.length === 0) return { error: 'Course not found', status: 404 };
  if (user.role !== 'admin' && rows[0].instructor_id !== user.id) {
    return { error: 'Access denied: you do not own this course', status: 403 };
  }
  return { course: rows[0] };
}

// GET /api/instructor/courses - List courses authored by instructor (or all for admin) + categories
export async function getInstructorCourses(req, res, next) {
  try {
    const isAdmin = req.user.role === 'admin';
    const [categories] = await pool.query(`SELECT id, name, slug FROM categories ORDER BY id ASC`);

    const query = `
      SELECT c.*, cat.name AS category_name, cat.slug AS category_slug,
             u.name AS instructor_name,
             (SELECT COUNT(*) FROM course_modules WHERE course_id = c.id) AS module_count,
             (SELECT COUNT(*) FROM lessons l JOIN course_modules m ON l.module_id = m.id WHERE m.course_id = c.id) AS lesson_count,
             (SELECT COUNT(*) FROM exercises e JOIN lessons l ON e.lesson_id = l.id JOIN course_modules m ON l.module_id = m.id WHERE m.course_id = c.id) AS exercise_count,
             (SELECT COUNT(*) FROM enrollments WHERE course_id = c.id) AS student_count
      FROM courses c
      JOIN categories cat ON c.category_id = cat.id
      JOIN users u ON c.instructor_id = u.id
      ${isAdmin ? '' : 'WHERE c.instructor_id = ?'}
      ORDER BY c.created_at DESC
    `;

    const [courses] = await pool.query(query, isAdmin ? [] : [req.user.id]);

    return sendSuccess(res, { courses, categories }, 'Instructor courses retrieved');
  } catch (error) {
    next(error);
  }
}

// GET /api/instructor/courses/:id - Full editable curriculum, exercises & quiz tree
export async function getInstructorCourseDetail(req, res, next) {
  try {
    const access = await verifyCourseAccess(req.params.id, req.user);
    if (access.error) return sendError(res, access.error, access.status);

    const course = access.course;

    const [modules] = await pool.query(
      `SELECT * FROM course_modules WHERE course_id = ? ORDER BY position ASC, id ASC`,
      [course.id]
    );

    for (const mod of modules) {
      const [lessons] = await pool.query(
        `SELECT * FROM lessons WHERE module_id = ? ORDER BY position ASC, id ASC`,
        [mod.id]
      );
      for (const lesson of lessons) {
        const [exercises] = await pool.query(
          `SELECT * FROM exercises WHERE lesson_id = ? LIMIT 1`,
          [lesson.id]
        );
        lesson.exercise = exercises.length > 0 ? exercises[0] : null;
      }
      mod.lessons = lessons;
    }

    const [quizzes] = await pool.query(
      `SELECT * FROM quizzes WHERE course_id = ? LIMIT 1`,
      [course.id]
    );
    let quiz = quizzes.length > 0 ? quizzes[0] : null;

    if (quiz) {
      const [questions] = await pool.query(
        `SELECT * FROM questions WHERE quiz_id = ? ORDER BY position ASC, id ASC`,
        [quiz.id]
      );
      for (const q of questions) {
        const [options] = await pool.query(
          `SELECT id, label, is_correct FROM question_options WHERE question_id = ? ORDER BY id ASC`,
          [q.id]
        );
        q.options = options;
      }
      quiz.questions = questions;
    }

    return sendSuccess(res, { course, modules, quiz }, 'Course authoring details retrieved');
  } catch (error) {
    next(error);
  }
}

// POST /api/instructor/courses - Create new course
export async function createCourse(req, res, next) {
  try {
    const {
      title,
      category_id,
      description,
      level = 'beginner',
      duration_minutes = 60,
      status = 'draft',
      thumbnail_url
    } = req.body;

    if (!title || !category_id || !description) {
      return sendError(res, 'Title, category, and description are required', 400);
    }

    const baseSlug = slugify(title) || 'course';
    const uniqueSlug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;
    const defaultThumb = thumbnail_url?.trim() ||
      'https://images.unsplash.com/photo-1516116216624-53e697fedbea?auto=format&fit=crop&w=800&q=80';

    const [result] = await pool.query(
      `INSERT INTO courses (instructor_id, category_id, title, slug, description, thumbnail_url, level, duration_minutes, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user.id,
        Number(category_id),
        title.trim(),
        uniqueSlug,
        description.trim(),
        defaultThumb,
        level,
        Number(duration_minutes) || 60,
        status === 'published' ? 'published' : 'draft'
      ]
    );

    const [rows] = await pool.query(`SELECT * FROM courses WHERE id = ?`, [result.insertId]);
    return sendSuccess(res, { course: rows[0] }, 'Course created successfully', 201);
  } catch (error) {
    next(error);
  }
}

// PUT /api/instructor/courses/:id - Update course metadata or publish status
export async function updateCourse(req, res, next) {
  try {
    const access = await verifyCourseAccess(req.params.id, req.user);
    if (access.error) return sendError(res, access.error, access.status);

    const { title, category_id, description, level, duration_minutes, status, thumbnail_url } = req.body;
    const current = access.course;

    await pool.query(
      `UPDATE courses
       SET title = ?, category_id = ?, description = ?, level = ?, duration_minutes = ?, status = ?, thumbnail_url = ?
       WHERE id = ?`,
      [
        title?.trim() || current.title,
        category_id ? Number(category_id) : current.category_id,
        description?.trim() || current.description,
        level || current.level,
        duration_minutes !== undefined ? Number(duration_minutes) : current.duration_minutes,
        status && ['draft', 'published'].includes(status) ? status : current.status,
        thumbnail_url?.trim() || current.thumbnail_url,
        current.id
      ]
    );

    const [updated] = await pool.query(`SELECT * FROM courses WHERE id = ?`, [current.id]);
    return sendSuccess(res, { course: updated[0] }, 'Course updated successfully');
  } catch (error) {
    next(error);
  }
}

// DELETE /api/instructor/courses/:id
export async function deleteCourse(req, res, next) {
  try {
    const access = await verifyCourseAccess(req.params.id, req.user);
    if (access.error) return sendError(res, access.error, access.status);

    await pool.query(`DELETE FROM courses WHERE id = ?`, [access.course.id]);
    return sendSuccess(res, { deleted: true }, 'Course deleted');
  } catch (error) {
    next(error);
  }
}

// POST /api/instructor/courses/:id/modules - Add module
export async function createModule(req, res, next) {
  try {
    const access = await verifyCourseAccess(req.params.id, req.user);
    if (access.error) return sendError(res, access.error, access.status);

    const { title } = req.body;
    if (!title?.trim()) return sendError(res, 'Module title is required', 400);

    const [maxPos] = await pool.query(
      `SELECT COALESCE(MAX(position), 0) AS maxPos FROM course_modules WHERE course_id = ?`,
      [access.course.id]
    );

    const [result] = await pool.query(
      `INSERT INTO course_modules (course_id, title, position) VALUES (?, ?, ?)`,
      [access.course.id, title.trim(), maxPos[0].maxPos + 1]
    );

    const [rows] = await pool.query(`SELECT * FROM course_modules WHERE id = ?`, [result.insertId]);
    return sendSuccess(res, { module: rows[0] }, 'Module added', 201);
  } catch (error) {
    next(error);
  }
}

// DELETE /api/instructor/modules/:moduleId
export async function deleteModule(req, res, next) {
  try {
    const [modRows] = await pool.query(`SELECT * FROM course_modules WHERE id = ?`, [req.params.moduleId]);
    if (modRows.length === 0) return sendError(res, 'Module not found', 404);

    const access = await verifyCourseAccess(modRows[0].course_id, req.user);
    if (access.error) return sendError(res, access.error, access.status);

    await pool.query(`DELETE FROM course_modules WHERE id = ?`, [req.params.moduleId]);
    return sendSuccess(res, { deleted: true }, 'Module removed');
  } catch (error) {
    next(error);
  }
}

// POST /api/instructor/modules/:moduleId/lessons - Create lesson
export async function createLesson(req, res, next) {
  try {
    const [modRows] = await pool.query(`SELECT * FROM course_modules WHERE id = ?`, [req.params.moduleId]);
    if (modRows.length === 0) return sendError(res, 'Module not found', 404);

    const access = await verifyCourseAccess(modRows[0].course_id, req.user);
    if (access.error) return sendError(res, access.error, access.status);

    const { title, content, starter_code } = req.body;
    if (!title?.trim() || !content?.trim()) {
      return sendError(res, 'Lesson title and Markdown content are required', 400);
    }

    const [maxPos] = await pool.query(
      `SELECT COALESCE(MAX(position), 0) AS maxPos FROM lessons WHERE module_id = ?`,
      [modRows[0].id]
    );

    const starterPayload = JSON.stringify(starter_code || { html: '<h1>Hello!</h1>', css: '', js: '' });

    const [result] = await pool.query(
      `INSERT INTO lessons (module_id, title, content, starter_code, position) VALUES (?, ?, ?, ?, ?)`,
      [modRows[0].id, title.trim(), content, starterPayload, maxPos[0].maxPos + 1]
    );

    const [rows] = await pool.query(`SELECT * FROM lessons WHERE id = ?`, [result.insertId]);
    return sendSuccess(res, { lesson: rows[0] }, 'Lesson created', 201);
  } catch (error) {
    next(error);
  }
}

// PUT /api/instructor/lessons/:lessonId - Update lesson content & starter code
export async function updateLesson(req, res, next) {
  try {
    const [lRows] = await pool.query(
      `SELECT l.*, m.course_id FROM lessons l JOIN course_modules m ON l.module_id = m.id WHERE l.id = ?`,
      [req.params.lessonId]
    );
    if (lRows.length === 0) return sendError(res, 'Lesson not found', 404);

    const access = await verifyCourseAccess(lRows[0].course_id, req.user);
    if (access.error) return sendError(res, access.error, access.status);

    const { title, content, starter_code } = req.body;
    const starterPayload = starter_code ? JSON.stringify(starter_code) : JSON.stringify(lRows[0].starter_code || {});

    await pool.query(
      `UPDATE lessons SET title = ?, content = ?, starter_code = ? WHERE id = ?`,
      [title?.trim() || lRows[0].title, content ?? lRows[0].content, starterPayload, lRows[0].id]
    );

    const [rows] = await pool.query(`SELECT * FROM lessons WHERE id = ?`, [lRows[0].id]);
    return sendSuccess(res, { lesson: rows[0] }, 'Lesson updated');
  } catch (error) {
    next(error);
  }
}

// DELETE /api/instructor/lessons/:lessonId
export async function deleteLesson(req, res, next) {
  try {
    const [lRows] = await pool.query(
      `SELECT l.id, m.course_id FROM lessons l JOIN course_modules m ON l.module_id = m.id WHERE l.id = ?`,
      [req.params.lessonId]
    );
    if (lRows.length === 0) return sendError(res, 'Lesson not found', 404);

    const access = await verifyCourseAccess(lRows[0].course_id, req.user);
    if (access.error) return sendError(res, access.error, access.status);

    await pool.query(`DELETE FROM lessons WHERE id = ?`, [lRows[0].id]);
    return sendSuccess(res, { deleted: true }, 'Lesson deleted');
  } catch (error) {
    next(error);
  }
}

// PUT /api/instructor/lessons/:lessonId/exercise - Create or update exercise & check_rules
export async function upsertLessonExercise(req, res, next) {
  try {
    const [lRows] = await pool.query(
      `SELECT l.id, m.course_id FROM lessons l JOIN course_modules m ON l.module_id = m.id WHERE l.id = ?`,
      [req.params.lessonId]
    );
    if (lRows.length === 0) return sendError(res, 'Lesson not found', 404);

    const access = await verifyCourseAccess(lRows[0].course_id, req.user);
    if (access.error) return sendError(res, access.error, access.status);

    const { instructions, starter_code, check_type, check_rules } = req.body;
    if (!instructions?.trim() || !Array.isArray(check_rules) || check_rules.length === 0) {
      return sendError(res, 'Exercise instructions and at least one validation rule are required', 400);
    }

    const validTypes = ['html_structure', 'css_rule', 'text_match', 'js_test'];
    if (!validTypes.includes(check_type)) {
      return sendError(res, 'Invalid check_type', 400);
    }

    const [existing] = await pool.query(`SELECT id FROM exercises WHERE lesson_id = ? LIMIT 1`, [lRows[0].id]);
    const starterJson = JSON.stringify(starter_code || { html: '', css: '', js: '' });
    const rulesJson = JSON.stringify(check_rules);

    if (existing.length > 0) {
      await pool.query(
        `UPDATE exercises SET instructions = ?, starter_code = ?, check_type = ?, check_rules = ? WHERE id = ?`,
        [instructions.trim(), starterJson, check_type, rulesJson, existing[0].id]
      );
      const [updated] = await pool.query(`SELECT * FROM exercises WHERE id = ?`, [existing[0].id]);
      return sendSuccess(res, { exercise: updated[0] }, 'Exercise updated');
    }

    const [result] = await pool.query(
      `INSERT INTO exercises (lesson_id, instructions, starter_code, check_type, check_rules) VALUES (?, ?, ?, ?, ?)`,
      [lRows[0].id, instructions.trim(), starterJson, check_type, rulesJson]
    );
    const [created] = await pool.query(`SELECT * FROM exercises WHERE id = ?`, [result.insertId]);
    return sendSuccess(res, { exercise: created[0] }, 'Exercise created', 201);
  } catch (error) {
    next(error);
  }
}

// DELETE /api/instructor/exercises/:exerciseId
export async function deleteExercise(req, res, next) {
  try {
    const [exRows] = await pool.query(
      `SELECT e.id, m.course_id
       FROM exercises e
       JOIN lessons l ON e.lesson_id = l.id
       JOIN course_modules m ON l.module_id = m.id
       WHERE e.id = ?`,
      [req.params.exerciseId]
    );
    if (exRows.length === 0) return sendError(res, 'Exercise not found', 404);

    const access = await verifyCourseAccess(exRows[0].course_id, req.user);
    if (access.error) return sendError(res, access.error, access.status);

    await pool.query(`DELETE FROM exercises WHERE id = ?`, [exRows[0].id]);
    return sendSuccess(res, { deleted: true }, 'Exercise deleted');
  } catch (error) {
    next(error);
  }
}

// PUT /api/instructor/courses/:id/quiz - Create or update course certification quiz metadata
export async function upsertCourseQuiz(req, res, next) {
  try {
    const access = await verifyCourseAccess(req.params.id, req.user);
    if (access.error) return sendError(res, access.error, access.status);

    const { title, description = '', pass_mark = 80, time_limit_minutes = 15 } = req.body;
    if (!title?.trim()) return sendError(res, 'Quiz title is required', 400);

    const [existing] = await pool.query(`SELECT id FROM quizzes WHERE course_id = ? LIMIT 1`, [access.course.id]);

    if (existing.length > 0) {
      await pool.query(
        `UPDATE quizzes SET title = ?, description = ?, pass_mark = ?, time_limit_minutes = ? WHERE id = ?`,
        [title.trim(), description.trim(), Number(pass_mark) || 80, Number(time_limit_minutes) || 15, existing[0].id]
      );
      const [updated] = await pool.query(`SELECT * FROM quizzes WHERE id = ?`, [existing[0].id]);
      return sendSuccess(res, { quiz: updated[0] }, 'Quiz settings updated');
    }

    const [result] = await pool.query(
      `INSERT INTO quizzes (course_id, title, description, pass_mark, time_limit_minutes) VALUES (?, ?, ?, ?, ?)`,
      [access.course.id, title.trim(), description.trim(), Number(pass_mark) || 80, Number(time_limit_minutes) || 15]
    );
    const [created] = await pool.query(`SELECT * FROM quizzes WHERE id = ?`, [result.insertId]);
    return sendSuccess(res, { quiz: created[0] }, 'Certification quiz created', 201);
  } catch (error) {
    next(error);
  }
}

// POST /api/instructor/quizzes/:quizId/questions - Add question + options
export async function addQuizQuestion(req, res, next) {
  try {
    const [qRows] = await pool.query(`SELECT * FROM quizzes WHERE id = ?`, [req.params.quizId]);
    if (qRows.length === 0) return sendError(res, 'Quiz not found', 404);

    const access = await verifyCourseAccess(qRows[0].course_id, req.user);
    if (access.error) return sendError(res, access.error, access.status);

    const { prompt, type = 'multiple_choice', points = 1, options } = req.body;
    if (!prompt?.trim() || !Array.isArray(options) || options.length < 2) {
      return sendError(res, 'Question prompt and at least 2 options are required', 400);
    }
    if (!options.some((opt) => opt.is_correct)) {
      return sendError(res, 'Please mark at least one option as correct', 400);
    }

    const [maxPos] = await pool.query(
      `SELECT COALESCE(MAX(position), 0) AS maxPos FROM questions WHERE quiz_id = ?`,
      [qRows[0].id]
    );

    const [result] = await pool.query(
      `INSERT INTO questions (quiz_id, type, prompt, points, position) VALUES (?, ?, ?, ?, ?)`,
      [qRows[0].id, type, prompt.trim(), Number(points) || 1, maxPos[0].maxPos + 1]
    );

    const questionId = result.insertId;
    for (const opt of options) {
      if (opt.label?.trim()) {
        await pool.query(
          `INSERT INTO question_options (question_id, label, is_correct) VALUES (?, ?, ?)`,
          [questionId, opt.label.trim(), Boolean(opt.is_correct)]
        );
      }
    }

    const [question] = await pool.query(`SELECT * FROM questions WHERE id = ?`, [questionId]);
    const [savedOpts] = await pool.query(`SELECT * FROM question_options WHERE question_id = ?`, [questionId]);
    question[0].options = savedOpts;

    return sendSuccess(res, { question: question[0] }, 'Question added to quiz', 201);
  } catch (error) {
    next(error);
  }
}

// DELETE /api/instructor/questions/:questionId
export async function deleteQuizQuestion(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT q.id, z.course_id
       FROM questions q
       JOIN quizzes z ON q.quiz_id = z.id
       WHERE q.id = ?`,
      [req.params.questionId]
    );
    if (rows.length === 0) return sendError(res, 'Question not found', 404);

    const access = await verifyCourseAccess(rows[0].course_id, req.user);
    if (access.error) return sendError(res, access.error, access.status);

    await pool.query(`DELETE FROM questions WHERE id = ?`, [rows[0].id]);
    return sendSuccess(res, { deleted: true }, 'Question deleted');
  } catch (error) {
    next(error);
  }
}
