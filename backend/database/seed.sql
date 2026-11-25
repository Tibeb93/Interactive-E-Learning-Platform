-- =============================================================================
-- Interactive E-Learning Platform - Database Seed Data
-- Standard: Client-Ready Evaluation Demo Data
-- Default Credentials: password is 'password' for all seeded users
-- Bcrypt Hash: $2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi
-- =============================================================================

SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE course_reviews;
TRUNCATE TABLE certificates;
TRUNCATE TABLE quiz_answers;
TRUNCATE TABLE quiz_attempts;
TRUNCATE TABLE question_options;
TRUNCATE TABLE questions;
TRUNCATE TABLE quizzes;
TRUNCATE TABLE exercise_submissions;
TRUNCATE TABLE exercises;
TRUNCATE TABLE lesson_progress;
TRUNCATE TABLE enrollments;
TRUNCATE TABLE materials;
TRUNCATE TABLE lessons;
TRUNCATE TABLE course_modules;
TRUNCATE TABLE courses;
TRUNCATE TABLE categories;
TRUNCATE TABLE password_resets;
TRUNCATE TABLE users;
TRUNCATE TABLE roles;

SET FOREIGN_KEY_CHECKS = 1;

-- -----------------------------------------------------------------------------
-- 1. ROLES
-- -----------------------------------------------------------------------------
INSERT INTO roles (id, name, description) VALUES
(1, 'admin', 'System administrator with full access to user management, analytics and courses'),
(2, 'instructor', 'Educator capable of creating and managing courses, modules, exercises and quizzes'),
(3, 'student', 'Enrolled learner completing lessons, running code, taking quizzes and earning certificates');

-- -----------------------------------------------------------------------------
-- 2. USERS (Default password: 'password')
-- -----------------------------------------------------------------------------
INSERT INTO users (id, role_id, name, email, password_hash, avatar_url, bio) VALUES
(1, 1, 'System Administrator', 'admin@elearning.test', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80', 'Platform supervisor and lead systems administrator.'),
(2, 2, 'Sarah Jenkins', 'instructor@elearning.test', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=256&q=80', 'Senior Full-Stack Developer & Technical Educator with 10+ years of web curriculum experience.'),
(3, 3, 'Alex Mercer', 'student@elearning.test', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80', 'Aspiring software developer pursuing full-stack web certification.');

-- -----------------------------------------------------------------------------
-- 3. CATEGORIES
-- -----------------------------------------------------------------------------
INSERT INTO categories (id, name, slug, description, icon_name) VALUES
(1, 'HTML5 Fundamentals', 'html', 'The semantic backbone of the World Wide Web. Learn modern HTML5 markup and accessibility.', 'Code'),
(2, 'CSS3 & Modern Styling', 'css', 'Master visual styling, Flexbox, CSS Grid, animations, and responsive mobile-first design.', 'Palette'),
(3, 'JavaScript & DOM Logic', 'javascript', 'Interactive programming, asynchronous execution, and modern ES6+ browser DOM manipulation.', 'Zap');

-- -----------------------------------------------------------------------------
-- 4. COURSES
-- -----------------------------------------------------------------------------
INSERT INTO courses (id, instructor_id, category_id, title, slug, description, thumbnail_url, objectives, level, duration_minutes, status) VALUES
(1, 2, 1, 'HTML5 Web Development Essentials', 'html5-essentials', 'Master HTML5 from scratch. Learn semantic tags, forms, tables, media elements, and how to structure production-ready web pages.', 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80', '["Understand HTML document anatomy", "Utilize semantic elements for accessibility", "Build interactive web forms with validation", "Embed multimedia and sandboxed content"]', 'beginner', 120, 'published'),
(2, 2, 2, 'Modern CSS3: Flexbox, Grid & Layouts', 'modern-css3-mastery', 'Take your UI designs to the next level. Master modern CSS architecture, responsive design, Flexbox layouts, and CSS Grid systems.', 'https://images.unsplash.com/photo-1507238691740-187a5b1d37b8?auto=format&fit=crop&w=800&q=80', '["Master CSS Box Model and specificity", "Build responsive layouts using Flexbox", "Create complex 2D layouts with CSS Grid", "Implement smooth animations and transitions"]', 'beginner', 180, 'published'),
(3, 2, 3, 'JavaScript for Beginners: DOM & Events', 'javascript-beginners', 'Transform static pages into interactive web applications using modern JavaScript. Learn DOM selection, event listeners, and dynamic UI rendering.', 'https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?auto=format&fit=crop&w=800&q=80', '["Master variables, data types, and functions", "Manipulate the DOM dynamically", "Handle user events and input validation", "Work with APIs and asynchronous JavaScript"]', 'intermediate', 240, 'published');

-- -----------------------------------------------------------------------------
-- 5. COURSE_MODULES (For Course 1: HTML5 Essentials)
-- -----------------------------------------------------------------------------
INSERT INTO course_modules (id, course_id, title, position) VALUES
(1, 1, 'Module 1: Introduction to HTML5 & Web Architecture', 1),
(2, 1, 'Module 2: Semantic Elements & Page Structure', 2),
(3, 1, 'Module 3: Forms, Inputs & Interactive Media', 3);

-- -----------------------------------------------------------------------------
-- 6. LESSONS (For Course 1)
-- -----------------------------------------------------------------------------
INSERT INTO lessons (id, module_id, title, content, starter_code, position) VALUES
(1, 1, 'Welcome to HTML & The Anatomy of a Tag', 
'# Welcome to HTML5\n\nHTML (**HyperText Markup Language**) is the foundational building block of the Web. It defines the meaning and structure of web content.\n\n### Anatomy of an HTML Element\n\n```html\n<p class="intro">Hello, World!</p>\n```\n\n* **Opening tag:** `<p>` specifies the start of a paragraph element.\n* **Attributes:** `class="intro"` provides metadata or styling hooks.\n* **Content:** `Hello, World!` is the rendered text.\n* **Closing tag:** `</p>` signals the boundary.\n\n### The Minimum Valid HTML5 Document\n\n```html\n<!DOCTYPE html>\n<html lang="en">\n  <head>\n    <meta charset="UTF-8" />\n    <title>My First Page</title>\n  </head>\n  <body>\n    <h1>Welcome to Coding!</h1>\n    <p>This is my first live HTML document.</p>\n  </body>\n</html>\n```\n\nPractice writing this structure in the interactive editor to your right!', 
JSON_OBJECT(
  'html', '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <title>Anatomy of HTML</title>\n</head>\n<body>\n  <h1>Welcome to HTML5!</h1>\n  <p>Edit this code in your editor.</p>\n</body>\n</html>',
  'css', 'body {\n  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;\n  padding: 24px;\n  color: #1e293b;\n  background-color: #f8fafc;\n}\nh1 {\n  color: #4f46e5;\n}',
  'js', 'console.log("Welcome to the Interactive HTML5 Sandbox!");'
), 1),

(2, 1, 'Headings, Paragraphs & Text Formatting', 
'# Headings and Paragraphs\n\nHTML offers six levels of section headings: `<h1>` through `<h6>`. `<h1>` is the highest section level and `<h6>` is the lowest.\n\n### Best Practices\n1. Use only one `<h1>` per page for search engines and screen readers.\n2. Do not skip heading levels (e.g. from `<h2>` directly to `<h4>`).\n3. Use `<p>` for standard textual paragraphs.\n\n### Interactive Exercise Ahead\nIn the next tab, you will build a structured page with an `<h1>` heading, an `<h2>` subheading, and two descriptive paragraphs.', 
JSON_OBJECT(
  'html', '<!DOCTYPE html>\n<html>\n<head>\n  <title>Headings Practice</title>\n</head>\n<body>\n  <!-- Write an h1 heading and paragraph below -->\n</body>\n</html>',
  'css', 'body { font-family: sans-serif; padding: 20px; }',
  'js', ''
), 2),

(3, 2, 'Semantic Layout Elements: header, main, footer', 
'# Semantic HTML5 Elements\n\nSemantic elements clearly describe their meaning to both the browser and the developer:\n\n* `<header>`: Introductory content or navigational links.\n* `<nav>`: Primary navigation section.\n* `<main>`: Dominant content of the document `<body>`.\n* `<article>`: Self-contained composition.\n* `<footer>`: Author information, copyright, or contact links.\n\n### Why Semantics Matter\nUsing semantic tags enhances **Accessibility (a11y)** for screen readers and vastly improves **SEO** ranking compared to generic `<div>` tags.', 
JSON_OBJECT(
  'html', '<header>\n  <h1>My Portfolio</h1>\n</header>\n<main>\n  <p>Welcome to my professional showcase.</p>\n</main>\n<footer>\n  <p>&copy; 2026 All Rights Reserved.</p>\n</footer>',
  'css', 'header { background: #4f46e5; color: white; padding: 1rem; border-radius: 8px; }\nmain { margin: 1rem 0; padding: 1rem; background: white; border: 1px solid #e2e8f0; }\nfooter { text-align: center; color: #64748b; font-size: 0.875rem; }',
  'js', ''
), 1);

-- -----------------------------------------------------------------------------
-- 7. EXERCISES (Interactive Evaluated Challenges)
-- -----------------------------------------------------------------------------
INSERT INTO exercises (id, lesson_id, instructions, starter_code, solution_code, check_type, check_rules) VALUES
(1, 2, 
'### Exercise 1: Build a Profile Card Structure\n\n1. Add an `<h1>` heading containing the text **Developer Profile**.\n2. Add an `<h2>` subheading containing your role or title (e.g. **Frontend Engineer**).\n3. Add at least one `<p>` paragraph describing your background.',
JSON_OBJECT(
  'html', '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <title>Profile Card</title>\n</head>\n<body>\n  <!-- Add your code below -->\n\n</body>\n</html>',
  'css', 'body {\n  font-family: sans-serif;\n  padding: 24px;\n  background: #f1f5f9;\n}\nh1 {\n  color: #4f46e5;\n}\nh2 {\n  color: #64748b;\n}',
  'js', 'console.log("Ready to evaluate profile exercise.");'
),
JSON_OBJECT(
  'html', '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <title>Profile Card</title>\n</head>\n<body>\n  <h1>Developer Profile</h1>\n  <h2>Frontend Engineer</h2>\n  <p>Passionate about building client-ready web applications.</p>\n</body>\n</html>',
  'css', '',
  'js', ''
),
'html_structure',
JSON_ARRAY(
  JSON_OBJECT('selector', 'h1', 'count', 1, 'message', 'Document must contain exactly one <h1> heading.'),
  JSON_OBJECT('selector', 'h2', 'count', 1, 'message', 'Document must contain an <h2> subheading.'),
  JSON_OBJECT('selector', 'p', 'count', 1, 'message', 'Document must contain at least one <p> paragraph tag.')
));

-- -----------------------------------------------------------------------------
-- 8. QUIZZES (Assessment for Course 1)
-- -----------------------------------------------------------------------------
INSERT INTO quizzes (id, course_id, title, description, pass_mark, time_limit_minutes) VALUES
(1, 1, 'HTML5 Web Development Certification Exam', 'Comprehensive evaluation of HTML5 document syntax, semantic tags, accessibility, and client sandboxing principles.', 80, 15);

-- -----------------------------------------------------------------------------
-- 9. QUESTIONS (For Quiz 1)
-- -----------------------------------------------------------------------------
INSERT INTO questions (id, quiz_id, type, prompt, correct_text, points, position) VALUES
(1, 1, 'multiple_choice', 'What does the HTML acronym stand for?', NULL, 1, 1),
(2, 1, 'multiple_choice', 'Which HTML element is the recommended semantic container for the main unique content of a document?', NULL, 1, 2),
(3, 1, 'true_false', 'An <iframe> element configured with sandbox="allow-scripts" without "allow-same-origin" is blocked from reading the parent window''s localStorage.', NULL, 1, 3),
(4, 1, 'multiple_choice', 'Which HTML attribute specifies an alternate text for an image if the image cannot be displayed?', NULL, 1, 4),
(5, 1, 'multiple_choice', 'Why should learner JavaScript code be executed inside an isolated client iframe rather than on a Node.js server?', NULL, 1, 5);

-- -----------------------------------------------------------------------------
-- 10. QUESTION_OPTIONS (For Quiz 1 Questions)
-- -----------------------------------------------------------------------------
-- Q1 Options
INSERT INTO question_options (question_id, label, is_correct) VALUES
(1, 'HyperText Markup Language', TRUE),
(1, 'High-Tech Modern Language', FALSE),
(1, 'Hyperlink and Text Management Language', FALSE),
(1, 'Home Tool Markup Language', FALSE);

-- Q2 Options
INSERT INTO question_options (question_id, label, is_correct) VALUES
(2, '<main>', TRUE),
(2, '<content>', FALSE),
(2, '<section-body>', FALSE),
(2, '<container>', FALSE);

-- Q3 Options
INSERT INTO question_options (question_id, label, is_correct) VALUES
(3, 'True (The browser treats it as a unique opaque origin, blocking token and storage access)', TRUE),
(3, 'False (The iframe always shares parent cookies and localStorage)', FALSE);

-- Q4 Options
INSERT INTO question_options (question_id, label, is_correct) VALUES
(4, 'alt', TRUE),
(4, 'title', FALSE),
(4, 'caption', FALSE),
(4, 'description', FALSE);

-- Q5 Options
INSERT INTO question_options (question_id, label, is_correct) VALUES
(5, 'To eliminate Remote Code Execution (RCE) and infinite loop Denial of Service (DoS) risks on the server.', TRUE),
(5, 'Because servers cannot execute JavaScript.', FALSE),
(5, 'To make the database queries faster.', FALSE),
(5, 'Because iframes automatically compile code to WebAssembly.', FALSE);

-- -----------------------------------------------------------------------------
-- 11. ENROLLMENTS & SAMPLE PROGRESS (Student 3 enrolled in Course 1)
-- -----------------------------------------------------------------------------
INSERT INTO enrollments (id, user_id, course_id, last_lesson_id) VALUES
(1, 3, 1, 1);

INSERT INTO lesson_progress (user_id, lesson_id) VALUES
(3, 1);
