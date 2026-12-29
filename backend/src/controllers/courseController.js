import pool from '../config/db.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import { calculateCourseProgress } from '../services/progressService.js';
import { getSettingValue } from '../controllers/settingsController.js';

// GET /api/courses - Public course catalog with filters & search
export async function getCourses(req, res, next) {
  try {
    const { category, level, search, page = 1, limit = 12 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = `
      SELECT c.id, c.title, c.slug, c.description, c.thumbnail_url, c.level, c.duration_minutes, c.status,
             cat.name AS category_name, cat.slug AS category_slug,
             u.name AS instructor_name, u.avatar_url AS instructor_avatar,
             (SELECT COUNT(*) FROM enrollments WHERE course_id = c.id) AS student_count,
             (SELECT COUNT(*) FROM lessons l JOIN course_modules cm ON l.module_id = cm.id WHERE cm.course_id = c.id) AS lessons_count
      FROM courses c
      JOIN categories cat ON c.category_id = cat.id
      JOIN users u ON c.instructor_id = u.id
      WHERE c.status = 'published'
    `;
    const params = [];

    if (category) {
      query += ` AND cat.slug = ?`;
      params.push(category);
    }

    if (level) {
      query += ` AND c.level = ?`;
      params.push(level);
    }

    if (search) {
      query += ` AND (c.title LIKE ? OR c.description LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY c.created_at DESC LIMIT ? OFFSET ?`;
    params.push(Number(limit), Number(offset));

    const [courses] = await pool.query(query, params);

    // Get total published count across catalog (and filtered total)
    const [countRows] = await pool.query(`SELECT COUNT(*) as total FROM courses WHERE status = 'published'`);
    const catalogTotal = countRows[0].total;

    return sendSuccess(res, {
      courses,
      pagination: {
        total: catalogTotal,
        catalogTotal,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(catalogTotal / Number(limit))
      }
    }, 'Course catalog retrieved');
  } catch (error) {
    next(error);
  }
}

// GET /api/courses/:id - Course syllabus, modules & lessons outline
export async function getCourseById(req, res, next) {
  try {
    const courseId = req.params.id;

    // Fetch course details
    const [courseRows] = await pool.query(
      `SELECT c.*, cat.name AS category_name, cat.slug AS category_slug,
              u.name AS instructor_name, u.avatar_url AS instructor_avatar, u.bio AS instructor_bio
       FROM courses c
       JOIN categories cat ON c.category_id = cat.id
       JOIN users u ON c.instructor_id = u.id
       WHERE c.id = ?`,
      [courseId]
    );

    if (courseRows.length === 0) {
      return sendError(res, 'Course not found', 404);
    }

    const course = courseRows[0];

    // Fetch modules and lessons
    const [modules] = await pool.query(
      `SELECT id, title, position 
       FROM course_modules 
       WHERE course_id = ? 
       ORDER BY position ASC`,
      [courseId]
    );

    const currentUserId = req.user?.id || 0;
    for (const mod of modules) {
      const [lessons] = await pool.query(
        `SELECT id, title, position, 
                (SELECT COUNT(*) FROM exercises WHERE lesson_id = lessons.id) AS has_exercise,
                (SELECT COUNT(*) FROM lesson_progress WHERE user_id = ? AND lesson_id = lessons.id) AS is_completed
         FROM lessons 
         WHERE module_id = ? 
         ORDER BY position ASC`,
        [currentUserId, mod.id]
      );
      mod.lessons = lessons;
    }

    course.modules = modules;

    // Check if user is authenticated and enrolled
    let isEnrolled = false;
    let progressPercentage = 0;

    if (req.user) {
      const [enrollment] = await pool.query(
        `SELECT id, last_lesson_id FROM enrollments WHERE user_id = ? AND course_id = ?`,
        [req.user.id, courseId]
      );

      if (enrollment.length > 0) {
        isEnrolled = true;
        const progress = await calculateCourseProgress(req.user.id, courseId);
        progressPercentage = progress.progressPercent;
        course.enrollment = {
          ...enrollment[0],
          next_incomplete_lesson_id: progress.nextIncompleteLessonId
        };
      }
    }

    return sendSuccess(res, {
      course,
      isEnrolled,
      progressPercentage
    }, 'Course details retrieved');
  } catch (error) {
    next(error);
  }
}

// POST /api/courses/:id/enroll - Enroll logged in student
export async function enrollCourse(req, res, next) {
  try {
    const courseId = req.params.id;
    const userId = req.user.id;

    // Check course existence
    const [courses] = await pool.query(`SELECT id FROM courses WHERE id = ?`, [courseId]);
    if (courses.length === 0) {
      return sendError(res, 'Course not found', 404);
    }

    // Check existing enrollment
    const [existing] = await pool.query(
      `SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?`,
      [userId, courseId]
    );

    if (existing.length > 0) {
      return sendSuccess(res, { enrollmentId: existing[0].id }, 'Already enrolled in this course');
    }

    // Find first lesson to bookmark
    const [firstLesson] = await pool.query(
      `SELECT l.id FROM lessons l JOIN course_modules m ON l.module_id = m.id WHERE m.course_id = ? ORDER BY m.position ASC, l.position ASC LIMIT 1`,
      [courseId]
    );

    const firstLessonId = firstLesson.length > 0 ? firstLesson[0].id : null;

    const [result] = await pool.query(
      `INSERT INTO enrollments (user_id, course_id, last_lesson_id) VALUES (?, ?, ?)`,
      [userId, courseId, firstLessonId]
    );

    return sendSuccess(res, { enrollmentId: result.insertId, firstLessonId }, 'Successfully enrolled in course', 201);
  } catch (error) {
    next(error);
  }
}

// GET /api/courses/:id/reviews - Public course ratings & student reviews
export async function getCourseReviews(req, res, next) {
  try {
    const courseId = req.params.id;
    const [reviews] = await pool.query(
      `SELECT r.id, r.rating, r.comment, r.created_at, u.id AS user_id, u.name AS user_name, u.avatar_url
       FROM course_reviews r
       JOIN users u ON r.user_id = u.id
       WHERE r.course_id = ?
       ORDER BY r.created_at DESC`,
      [courseId]
    );

    const totalReviews = reviews.length;
    const averageRating = totalReviews > 0
      ? Number((reviews.reduce((sum, r) => sum + Number(r.rating), 0) / totalReviews).toFixed(1))
      : 0;

    return sendSuccess(res, { reviews, totalReviews, averageRating }, 'Course reviews retrieved');
  } catch (error) {
    next(error);
  }
}

// POST /api/courses/:id/reviews - Submit or update course review (Enrolled students)
export async function upsertCourseReview(req, res, next) {
  try {
    const reviewsEnabled = await getSettingValue('enable_course_reviews', 'true');
    if (reviewsEnabled !== 'true') {
      return sendError(res, 'Course reviews are currently disabled by the administrator.', 403);
    }

    const courseId = req.params.id;
    const userId = req.user.id;
    const { rating, comment = '' } = req.body;

    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      return sendError(res, 'Rating must be an integer between 1 and 5', 400);
    }

    if (req.user.role === 'student') {
      const [enrolled] = await pool.query(
        `SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?`,
        [userId, courseId]
      );
      if (enrolled.length === 0) {
        return sendError(res, 'Please enroll in this course before leaving a review.', 403);
      }
    }

    await pool.query(
      `INSERT INTO course_reviews (course_id, user_id, rating, comment)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE rating = VALUES(rating), comment = VALUES(comment)`,
      [courseId, userId, numericRating, comment.trim()]
    );

    return sendSuccess(res, { saved: true }, 'Thank you for your review!', 201);
  } catch (error) {
    next(error);
  }
}
