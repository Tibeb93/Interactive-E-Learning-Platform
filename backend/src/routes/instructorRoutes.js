import express from 'express';
import {
  getInstructorCourses,
  getInstructorCourseDetail,
  createCourse,
  updateCourse,
  deleteCourse,
  createModule,
  deleteModule,
  createLesson,
  updateLesson,
  deleteLesson,
  upsertLessonExercise,
  deleteExercise,
  upsertCourseQuiz,
  addQuizQuestion,
  deleteQuizQuestion,
  createLessonMaterial,
  deleteLessonMaterial,
  getInstructorStudentResults
} from '../controllers/instructorController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Enforce authentication and instructor/admin authorization
router.use(authenticateToken);
router.use(requireRole('instructor', 'admin'));

// Courses
router.get('/courses', getInstructorCourses);
router.get('/courses/:id', getInstructorCourseDetail);
router.post('/courses', createCourse);
router.put('/courses/:id', updateCourse);
router.delete('/courses/:id', deleteCourse);

// Modules
router.post('/courses/:id/modules', createModule);
router.delete('/modules/:moduleId', deleteModule);

// Lessons
router.post('/modules/:moduleId/lessons', createLesson);
router.put('/lessons/:lessonId', updateLesson);
router.delete('/lessons/:lessonId', deleteLesson);

// Exercises & Rules
router.put('/lessons/:lessonId/exercise', upsertLessonExercise);
router.delete('/exercises/:exerciseId', deleteExercise);

// Quizzes & Questions
router.put('/courses/:id/quiz', upsertCourseQuiz);
router.post('/quizzes/:quizId/questions', addQuizQuestion);
router.delete('/questions/:questionId', deleteQuizQuestion);

// Materials & Student Results
router.post('/lessons/:lessonId/materials', createLessonMaterial);
router.delete('/materials/:materialId', deleteLessonMaterial);
router.get('/results', getInstructorStudentResults);

export default router;
