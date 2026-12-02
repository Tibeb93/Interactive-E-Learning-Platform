import pool from '../config/db.js';
import { generateCertificatePDF } from '../services/certificateService.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import crypto from 'crypto';

// POST /api/courses/:id/certificate - Eligibility verification gate & certificate minting
export async function claimCertificate(req, res, next) {
  try {
    const courseId = req.params.id;
    const userId = req.user.id;

    // Check enrollment
    const [enrollmentRows] = await pool.query(
      `SELECT id FROM enrollments WHERE user_id = ? AND course_id = ?`,
      [userId, courseId]
    );

    if (enrollmentRows.length === 0) {
      return sendError(res, 'You are not enrolled in this course', 400);
    }

    const enrollmentId = enrollmentRows[0].id;

    // Check if certificate already minted
    const [existingCert] = await pool.query(
      `SELECT certificate_code, issued_at FROM certificates WHERE enrollment_id = ?`,
      [enrollmentId]
    );

    if (existingCert.length > 0) {
      return sendSuccess(res, { certificate: existingCert[0] }, 'Certificate already issued');
    }

    // 1. Gate: Verify all lessons completed
    const [totalLessons] = await pool.query(
      `SELECT COUNT(*) as count FROM lessons l JOIN course_modules m ON l.module_id = m.id WHERE m.course_id = ?`,
      [courseId]
    );
    const [completedLessons] = await pool.query(
      `SELECT COUNT(*) as count FROM lesson_progress lp JOIN lessons l ON lp.lesson_id = l.id JOIN course_modules m ON l.module_id = m.id WHERE lp.user_id = ? AND m.course_id = ?`,
      [userId, courseId]
    );

    if (completedLessons[0].count < totalLessons[0].count) {
      return sendError(res, `Incomplete curriculum: ${completedLessons[0].count}/${totalLessons[0].count} lessons completed.`, 400);
    }

    // 2. Gate: Verify all coding exercises passed
    const [totalExercises] = await pool.query(
      `SELECT COUNT(*) as count
       FROM exercises e
       JOIN lessons l ON e.lesson_id = l.id
       JOIN course_modules m ON l.module_id = m.id
       WHERE m.course_id = ?`,
      [courseId]
    );
    const [passedExercises] = await pool.query(
      `SELECT COUNT(DISTINCT e.id) as count
       FROM exercise_submissions es
       JOIN exercises e ON es.exercise_id = e.id
       JOIN lessons l ON e.lesson_id = l.id
       JOIN course_modules m ON l.module_id = m.id
       WHERE es.user_id = ? AND m.course_id = ? AND es.passed = TRUE`,
      [userId, courseId]
    );

    if (passedExercises[0].count < totalExercises[0].count) {
      return sendError(
        res,
        `Incomplete coding challenges: ${passedExercises[0].count}/${totalExercises[0].count} exercises passed.`,
        400
      );
    }

    // 3. Gate: Verify quiz passed
    const [quizAttempts] = await pool.query(
      `SELECT qa.id, qa.score, qa.passed FROM quiz_attempts qa JOIN quizzes q ON qa.quiz_id = q.id WHERE q.course_id = ? AND qa.user_id = ? AND qa.passed = TRUE`,
      [courseId, userId]
    );

    if (quizAttempts.length === 0) {
      return sendError(res, 'Assessment requirement: You must pass the course certification quiz before claiming your credential.', 400);
    }

    // All gates passed: Mint unique certificate
    const certCode = `CERT-${new Date().getFullYear()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

    await pool.query(
      `INSERT INTO certificates (enrollment_id, certificate_code) VALUES (?, ?)`,
      [enrollmentId, certCode]
    );

    return sendSuccess(res, {
      certificateCode: certCode,
      issuedAt: new Date().toISOString()
    }, 'Congratulations! Certificate earned.', 201);
  } catch (error) {
    next(error);
  }
}

// GET /api/certificates/:code/pdf - Stream PDF certificate download
export async function downloadCertificatePDF(req, res, next) {
  try {
    const certCode = req.params.code;

    const [rows] = await pool.query(
      `SELECT c.certificate_code, c.issued_at, u.name AS student_name, crs.title AS course_title
       FROM certificates c
       JOIN enrollments e ON c.enrollment_id = e.id
       JOIN users u ON e.user_id = u.id
       JOIN courses crs ON e.course_id = crs.id
       WHERE c.certificate_code = ?`,
      [certCode]
    );

    if (rows.length === 0) {
      return sendError(res, 'Certificate not found', 404);
    }

    const cert = rows[0];
    const pdfBuffer = await generateCertificatePDF({
      studentName: cert.student_name,
      courseTitle: cert.course_title,
      certificateCode: cert.certificate_code,
      completionDate: new Date(cert.issued_at).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${cert.certificate_code}.pdf"`);
    return res.send(pdfBuffer);
  } catch (error) {
    next(error);
  }
}

// GET /api/certificates/verify/:code - Public zero-auth verification endpoint
export async function verifyCertificate(req, res, next) {
  try {
    const certCode = req.params.code;

    const [rows] = await pool.query(
      `SELECT c.certificate_code, c.issued_at, u.name AS student_name, crs.title AS course_title, crs.level
       FROM certificates c
       JOIN enrollments e ON c.enrollment_id = e.id
       JOIN users u ON e.user_id = u.id
       JOIN courses crs ON e.course_id = crs.id
       WHERE c.certificate_code = ?`,
      [certCode]
    );

    if (rows.length === 0) {
      return sendError(res, 'Invalid or unrecognized certificate code', 404);
    }

    return sendSuccess(res, {
      valid: true,
      certificate: rows[0]
    }, 'Certificate authenticity verified');
  } catch (error) {
    next(error);
  }
}
