-- =============================================================================
-- Interactive E-Learning Platform - Database Seed Data
-- Standard: Client-Ready Evaluation Demo Data (All 3 Tracks: HTML5, CSS3, JS)
-- Default Credentials: password is 'password' for all seeded users
-- Bcrypt Hash: $2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi
-- =============================================================================

SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE platform_settings;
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
INSERT INTO users (id, role_id, name, email, password_hash, avatar_url, bio, email_verified, email_verified_at) VALUES
(1, 1, 'System Administrator', 'admin@elearning.test', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80', 'Platform supervisor and lead systems administrator.', TRUE, NOW()),
(2, 2, 'Sarah Jenkins', 'instructor@elearning.test', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=256&q=80', 'Senior Full-Stack Developer & Technical Educator with 10+ years of web curriculum experience.', TRUE, NOW()),
(3, 3, 'Alex Mercer', 'student@elearning.test', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80', 'Aspiring software developer pursuing full-stack web certification.', TRUE, NOW());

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
(3, 2, 3, 'JavaScript for Beginners: DOM & Events', 'javascript-beginners', 'Transform static pages into interactive web applications using modern JavaScript. Learn DOM selection, event listeners, and dynamic UI rendering.', 'https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?auto=format&fit=crop&w=800&q=80', '["Master variables, data types, and functions", "Manipulate the DOM dynamically", "Handle user events and input validation", "Debug output in the virtual console"]', 'intermediate', 240, 'published');

-- -----------------------------------------------------------------------------
-- 5. COURSE_MODULES
-- -----------------------------------------------------------------------------
INSERT INTO course_modules (id, course_id, title, position) VALUES
-- Course 1: HTML5
(1, 1, 'Module 1: Introduction to HTML5 & Web Architecture', 1),
(2, 1, 'Module 2: Semantic Elements & Page Structure', 2),
(3, 1, 'Module 3: Forms, Inputs & Interactive Controls', 3),
-- Course 2: CSS3
(4, 2, 'Module 1: CSS Box Model, Typography & Cards', 1),
(5, 2, 'Module 2: Flexbox & Responsive Grid Layouts', 2),
-- Course 3: JavaScript
(6, 3, 'Module 1: Variables, Functions & Console Output', 1),
(7, 3, 'Module 2: DOM Selection & Event Listeners', 2);

-- -----------------------------------------------------------------------------
-- 6. LESSONS
-- -----------------------------------------------------------------------------
INSERT INTO lessons (id, module_id, title, content, starter_code, position) VALUES
-- ==================== COURSE 1: HTML5 ====================
(1, 1, 'Welcome to HTML & The Anatomy of a Tag',
'# Welcome to HTML5

HTML (**HyperText Markup Language**) is the foundational building block of the Web. It defines the meaning and structure of web content.

### Anatomy of an HTML Element

```html
<p class="intro">Hello, World!</p>
```

* **Opening tag:** `<p>` specifies the start of a paragraph element.
* **Attributes:** `class="intro"` provides metadata or styling hooks.
* **Content:** `Hello, World!` is the rendered text.
* **Closing tag:** `</p>` signals the boundary.

### The Minimum Valid HTML5 Document

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>My First Page</title>
  </head>
  <body>
    <h1>Welcome to Coding!</h1>
    <p>This is my first live HTML document.</p>
  </body>
</html>
```

Practice editing this structure in the interactive editor to your right and click **Run Code**!',
JSON_OBJECT(
  'html', '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <title>Anatomy of HTML</title>\n</head>\n<body>\n  <h1>Welcome to HTML5!</h1>\n  <p>Edit this code in your editor.</p>\n</body>\n</html>',
  'css', 'body {\n  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;\n  padding: 24px;\n  color: #1e293b;\n  background-color: #f8fafc;\n}\nh1 {\n  color: #4f46e5;\n}',
  'js', 'console.log("Welcome to the Interactive HTML5 Sandbox!");'
), 1),

(2, 1, 'Headings, Paragraphs & Text Formatting',
'# Headings and Paragraphs

HTML offers six levels of section headings: `<h1>` through `<h6>`. `<h1>` is the highest section level and `<h6>` is the lowest.

### Best Practices
1. Use only one `<h1>` per page for search engines and screen readers.
2. Do not skip heading levels (e.g., avoid jumping from `<h2>` directly to `<h4>`).
3. Use `<p>` for standard textual paragraphs.

### Interactive Exercise Ahead
Complete the **Coding Challenge** below by adding an `<h1>`, an `<h2>`, and at least one `<p>` element, then click **Submit Exercise**.',
JSON_OBJECT(
  'html', '<!DOCTYPE html>\n<html>\n<head>\n  <title>Headings Practice</title>\n</head>\n<body>\n  <!-- Write an h1, h2, and paragraph below -->\n</body>\n</html>',
  'css', 'body { font-family: sans-serif; padding: 20px; }',
  'js', ''
), 2),

(3, 2, 'Semantic Layout Elements: header, main, footer',
'# Semantic HTML5 Elements

Semantic elements clearly describe their meaning to both the browser and the developer:

* `<header>`: Introductory content or navigational links.
* `<nav>`: Primary navigation section.
* `<main>`: Dominant content of the document `<body>`.
* `<article>`: Self-contained composition.
* `<footer>`: Author information, copyright, or contact links.

### Why Semantics Matter
Using semantic tags enhances **Accessibility (a11y)** for screen readers and vastly improves **SEO** ranking compared to generic `<div>` tags.',
JSON_OBJECT(
  'html', '<header>\n  <h1>My Portfolio</h1>\n</header>\n<main>\n  <p>Welcome to my professional showcase.</p>\n</main>\n<footer>\n  <p>&copy; 2026 All Rights Reserved.</p>\n</footer>',
  'css', 'header { background: #4f46e5; color: white; padding: 1rem; border-radius: 8px; }\nmain { margin: 1rem 0; padding: 1rem; background: white; border: 1px solid #e2e8f0; border-radius: 8px; }\nfooter { text-align: center; color: #64748b; font-size: 0.875rem; }',
  'js', ''
), 1),

(4, 3, 'Building Interactive Forms & Inputs',
'# HTML5 Forms and Inputs

Forms allow users to enter data and submit it for processing. Every accessible form pairs `<label>` elements with `<input>` controls.

### Common Form Elements

```html
<form>
  <label for="email">Email Address</label>
  <input id="email" type="email" placeholder="you@example.com" required />
  <button type="submit">Subscribe</button>
</form>
```

* Use `type="email"` for built-in browser email validation.
* Always include a descriptive `<button type="submit">` so keyboard and screen-reader users can submit cleanly.',
JSON_OBJECT(
  'html', '<form>\n  <!-- Add label, email input, and submit button -->\n</form>',
  'css', 'body { font-family: sans-serif; padding: 24px; background: #f8fafc; }\nform { background: white; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; max-width: 320px; display: flex; flex-direction: column; gap: 10px; }\ninput { padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 8px; }\nbutton { background: #4f46e5; color: white; border: none; padding: 10px; border-radius: 8px; font-weight: 600; cursor: pointer; }',
  'js', ''
), 1),

-- ==================== COURSE 2: CSS3 ====================
(5, 4, 'CSS Selectors & The Box Model',
'# CSS Selectors & The Box Model

Every HTML element rendered by a browser is treated as a rectangular box consisting of four layers from inside out:

1. **Content:** The text or image inside the element.
2. **Padding:** Transparent space between content and border.
3. **Border:** A visible line wrapping padding and content.
4. **Margin:** Outer spacing separating the element from neighbors.

```css
.box {
  padding: 16px;
  border: 2px solid #4f46e5;
  margin: 20px;
  border-radius: 12px;
}
```

Experiment with padding and margin values in the sandbox to see the live layout update!',
JSON_OBJECT(
  'html', '<div class="box">\n  <h2>Box Model Demo</h2>\n  <p>Adjust padding, border, and margin in the CSS tab.</p>\n</div>',
  'css', 'body {\n  font-family: sans-serif;\n  background: #f1f5f9;\n  padding: 20px;\n}\n.box {\n  background: white;\n  padding: 24px;\n  border: 2px solid #4f46e5;\n  margin: 12px;\n  border-radius: 12px;\n}',
  'js', ''
), 1),

(6, 4, 'Designing UI Cards with Padding & Border Radius',
'# Designing Clean UI Cards

Modern web interfaces rely heavily on **card components** to group related information cleanly.

### Key Card Properties
* **`background` / `background-color`**: Sets the card surface (commonly `#ffffff` or `white`).
* **`padding`**: Gives breathing room inside the card (`16px` or `24px`).
* **`border-radius`**: Rounds corners smoothly (`12px` or `16px`).
* **`box-shadow`**: Adds subtle depth above the page background.

Complete the **Coding Challenge** below in the **CSS** tab to style the `.card` class!',
JSON_OBJECT(
  'html', '<div class="card">\n  <h3>Course Preview Card</h3>\n  <p>Style me using CSS padding and border-radius!</p>\n</div>',
  'css', 'body {\n  font-family: sans-serif;\n  background: #f8fafc;\n  padding: 32px;\n}\n\n.card {\n  background-color: white;\n  /* Add padding and border-radius below */\n}',
  'js', ''
), 2),

(7, 5, 'Mastering Flexbox Alignment',
'# CSS Flexbox Layout

**Flexbox** (`display: flex`) is a 1-dimensional layout model designed to distribute space and align items cleanly inside a container.

### Centering Items with Flexbox

```css
.container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 240px;
}
```

* **`justify-content`**: Aligns items along the main (horizontal) axis.
* **`align-items`**: Aligns items along the cross (vertical) axis.

Complete the **Coding Challenge** by configuring `.container` as a centered flex container!',
JSON_OBJECT(
  'html', '<div class="container">\n  <div class="badge">Centered Item</div>\n</div>',
  'css', 'body { font-family: sans-serif; margin: 0; background: #f8fafc; }\n.container {\n  min-height: 260px;\n  border: 2px dashed #cbd5e1;\n  /* Add display, justify-content, and align-items */\n}\n.badge {\n  background: #4f46e5;\n  color: white;\n  padding: 12px 20px;\n  border-radius: 10px;\n  font-weight: 600;\n}',
  'js', ''
), 1),

(8, 5, 'Responsive 2D Layouts with CSS Grid',
'# CSS Grid System

While Flexbox excels at 1D rows or columns, **CSS Grid** handles full 2-dimensional layouts with rows and columns simultaneously.

```css
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}
```

* `1fr` represents one fraction of the available container space.
* `gap` cleanly separates grid cells without awkward margin hacks.',
JSON_OBJECT(
  'html', '<div class="grid">\n  <div class="tile">Tile 1</div>\n  <div class="tile">Tile 2</div>\n  <div class="tile">Tile 3</div>\n  <div class="tile">Tile 4</div>\n  <div class="tile">Tile 5</div>\n  <div class="tile">Tile 6</div>\n</div>',
  'css', 'body { font-family: sans-serif; padding: 20px; background: #f8fafc; }\n.grid {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 12px;\n}\n.tile {\n  background: white;\n  border: 1px solid #e2e8f0;\n  padding: 20px;\n  text-align: center;\n  border-radius: 10px;\n  font-weight: 600;\n  color: #334155;\n}',
  'js', ''
), 2),

-- ==================== COURSE 3: JAVASCRIPT ====================
(9, 6, 'Variables, Functions & Virtual Console',
'# JavaScript Foundations

JavaScript brings logic and interactivity to web pages. Use `const` for constants, `let` for reassignable variables, and `function` declarations for reusable behavior.

```javascript
function greet(name) {
  return "Hello, " + name + "!";
}

console.log(greet("Developer"));
```

Every `console.log()` inside the sandboxed browser frame streams directly into the **Virtual Console** drawer below!

Complete the **Coding Challenge** in the **JS** tab and click **Run Code** before submitting.',
JSON_OBJECT(
  'html', '<div style="font-family: sans-serif; padding: 24px;">\n  <h2>JavaScript Console Lab</h2>\n  <p>Open the JS tab, write your greet function, and click Run Code.</p>\n</div>',
  'css', '',
  'js', '// Define function greet(name) and log its output\n'
), 1),

(10, 7, 'Querying & Updating the DOM',
'# Document Object Model (DOM)

The **DOM** is the browser''s live tree representation of your HTML document. JavaScript can read and modify elements dynamically using `document.querySelector()`.

```javascript
const title = document.querySelector("#status");
title.textContent = "DOM Updated Dynamically!";
title.style.color = "#16a34a";
```

* **`querySelector()`** accepts any standard CSS selector (`#id`, `.class`, `h1`).
* **`textContent`** safely updates visible text without parsing raw HTML.',
JSON_OBJECT(
  'html', '<div class="box">\n  <h2 id="status">Waiting for script...</h2>\n  <p>Watch how JavaScript updates the heading automatically.</p>\n</div>',
  'css', 'body { font-family: sans-serif; padding: 24px; background: #f8fafc; }\n.box { background: white; padding: 24px; border-radius: 12px; border: 1px solid #e2e8f0; }',
  'js', 'const statusEl = document.querySelector("#status");\nstatusEl.textContent = "DOM Updated Successfully!";\nstatusEl.style.color = "#4f46e5";\nconsole.log("Heading updated:", statusEl.textContent);'
), 1),

(11, 7, 'Interactive Click Events with addEventListener',
'# Handling User Events

Interactive web apps respond to user actions (clicks, typing, submissions) via **`addEventListener`**.

```javascript
const btn = document.querySelector("#actionBtn");
const output = document.querySelector("#counter");
let count = 0;

btn.addEventListener("click", () => {
  count++;
  output.textContent = count;
  console.log("Clicked!", count);
});
```

Complete the final **Coding Challenge** by attaching a `click` event listener to `#btn` that updates `#message`!',
JSON_OBJECT(
  'html', '<div class="card">\n  <h2 id="message">Not clicked yet</h2>\n  <button id="btn">Click Me</button>\n</div>',
  'css', 'body { font-family: sans-serif; padding: 24px; background: #f8fafc; }\n.card { background: white; padding: 24px; border-radius: 12px; border: 1px solid #e2e8f0; text-align: center; }\nbutton { background: #4f46e5; color: white; border: none; padding: 10px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; }',
  'js', 'const btn = document.querySelector("#btn");\n// Add a click event listener to update #message\n'
), 2);

-- -----------------------------------------------------------------------------
-- 7. EXERCISES (Interactive Evaluated Challenges across HTML, CSS & JS)
-- -----------------------------------------------------------------------------
INSERT INTO exercises (id, lesson_id, instructions, starter_code, solution_code, check_type, check_rules) VALUES
(1, 2,
'### Exercise 1: Build a Profile Card Structure

1. Add an `<h1>` heading containing the text **Developer Profile**.
2. Add an `<h2>` subheading containing your role or title (e.g. **Frontend Engineer**).
3. Add at least one `<p>` paragraph describing your background.',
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
  JSON_OBJECT('selector', 'h2', 'minCount', 1, 'message', 'Document must contain an <h2> subheading.'),
  JSON_OBJECT('selector', 'p', 'minCount', 1, 'message', 'Document must contain at least one <p> paragraph tag.')
)),

(2, 4,
'### Exercise 2: Create an Accessible Newsletter Form

1. Keep your `<form>` wrapper.
2. Add a `<label>` element inside the form.
3. Add an `<input>` with attribute `type="email"`.
4. Add a `<button>` element to submit the form.',
JSON_OBJECT(
  'html', '<form>\n  <!-- Add label, email input, and button -->\n</form>',
  'css', 'body { font-family: sans-serif; padding: 24px; background: #f8fafc; }\nform { background: white; padding: 20px; border-radius: 12px; border: 1px solid #e2e8f0; max-width: 320px; display: flex; flex-direction: column; gap: 10px; }\ninput { padding: 8px 12px; border: 1px solid #cbd5e1; border-radius: 8px; }\nbutton { background: #4f46e5; color: white; border: none; padding: 10px; border-radius: 8px; font-weight: 600; cursor: pointer; }',
  'js', ''
),
JSON_OBJECT(
  'html', '<form>\n  <label for="email">Email Address</label>\n  <input id="email" type="email" placeholder="you@example.com" required />\n  <button type="submit">Subscribe</button>\n</form>',
  'css', '',
  'js', ''
),
'html_structure',
JSON_ARRAY(
  JSON_OBJECT('selector', 'form', 'minCount', 1, 'message', 'Document must contain a <form> element.'),
  JSON_OBJECT('selector', 'form label', 'minCount', 1, 'message', 'Include a <label> element inside the <form>.'),
  JSON_OBJECT('selector', 'form input[type="email"]', 'minCount', 1, 'message', 'Include an <input type="email"> inside the <form>.'),
  JSON_OBJECT('selector', 'form button', 'minCount', 1, 'message', 'Include a <button> inside the <form>.')
)),

(3, 6,
'### Exercise 3: Style a UI Card Component

In the **CSS** tab, update the `.card` rule to include:
1. `padding` set to `24px`
2. `border-radius` set to `16px`
3. `background-color` set to `white`',
JSON_OBJECT(
  'html', '<div class="card">\n  <h3>Course Preview Card</h3>\n  <p>Style me using CSS padding and border-radius!</p>\n</div>',
  'css', 'body {\n  font-family: sans-serif;\n  background: #f8fafc;\n  padding: 32px;\n}\n\n.card {\n  background-color: white;\n  /* Add padding: 24px and border-radius: 16px */\n}',
  'js', ''
),
JSON_OBJECT(
  'html', '<div class="card">\n  <h3>Course Preview Card</h3>\n  <p>Style me using CSS padding and border-radius!</p>\n</div>',
  'css', '.card {\n  background-color: white;\n  padding: 24px;\n  border-radius: 16px;\n}',
  'js', ''
),
'css_rule',
JSON_ARRAY(
  JSON_OBJECT('selector', '.card', 'property', 'background-color', 'value', 'white', 'message', 'Set .card background-color to white.'),
  JSON_OBJECT('selector', '.card', 'property', 'padding', 'value', '24px', 'message', 'Set .card padding to 24px.'),
  JSON_OBJECT('selector', '.card', 'property', 'border-radius', 'value', '16px', 'message', 'Set .card border-radius to 16px.')
)),

(4, 7,
'### Exercise 4: Center Elements with Flexbox

In the **CSS** tab, update `.container` so the child `.badge` is centered both horizontally and vertically:
1. `display: flex`
2. `justify-content: center`
3. `align-items: center`',
JSON_OBJECT(
  'html', '<div class="container">\n  <div class="badge">Centered Item</div>\n</div>',
  'css', 'body { font-family: sans-serif; margin: 0; background: #f8fafc; }\n.container {\n  min-height: 260px;\n  border: 2px dashed #cbd5e1;\n  /* Add display, justify-content, and align-items */\n}\n.badge {\n  background: #4f46e5;\n  color: white;\n  padding: 12px 20px;\n  border-radius: 10px;\n  font-weight: 600;\n}',
  'js', ''
),
JSON_OBJECT(
  'html', '<div class="container">\n  <div class="badge">Centered Item</div>\n</div>',
  'css', '.container {\n  min-height: 260px;\n  display: flex;\n  justify-content: center;\n  align-items: center;\n}',
  'js', ''
),
'css_rule',
JSON_ARRAY(
  JSON_OBJECT('selector', '.container', 'property', 'display', 'value', 'flex', 'message', 'Set .container display to flex.'),
  JSON_OBJECT('selector', '.container', 'property', 'justify-content', 'value', 'center', 'message', 'Set justify-content to center on .container.'),
  JSON_OBJECT('selector', '.container', 'property', 'align-items', 'value', 'center', 'message', 'Set align-items to center on .container.')
)),

(5, 9,
'### Exercise 5: Write and Call a Greeting Function

In the **JS** tab:
1. Define a function named `greet` (e.g. `function greet(name) { ... }`).
2. Call `console.log(...)` to output a greeting message to the virtual console.',
JSON_OBJECT(
  'html', '<div style="font-family: sans-serif; padding: 24px;">\n  <h2>JavaScript Console Lab</h2>\n  <p>Open the JS tab, write your greet function, and click Run Code.</p>\n</div>',
  'css', '',
  'js', '// Define function greet(name) and log its output\n'
),
JSON_OBJECT(
  'html', '',
  'css', '',
  'js', 'function greet(name) {\n  return "Hello, " + name + "!";\n}\nconsole.log(greet("Developer"));'
),
'js_test',
JSON_ARRAY(
  JSON_OBJECT('pattern', '(function\\s+greet\\s*\\(|const\\s+greet\\s*=|let\\s+greet\\s*=)', 'message', 'Define a function named greet.'),
  JSON_OBJECT('pattern', 'console\\.log\\s*\\(', 'message', 'Call console.log() to print your greeting.')
)),

(6, 11,
'### Exercise 6: Interactive Button Click Listener

In the **JS** tab:
1. Attach a `click` event listener to `#btn` using `addEventListener(''click'', ...)`.
2. Inside the callback, update `#message` using `textContent` or `innerText`.',
JSON_OBJECT(
  'html', '<div class="card">\n  <h2 id="message">Not clicked yet</h2>\n  <button id="btn">Click Me</button>\n</div>',
  'css', 'body { font-family: sans-serif; padding: 24px; background: #f8fafc; }\n.card { background: white; padding: 24px; border-radius: 12px; border: 1px solid #e2e8f0; text-align: center; }\nbutton { background: #4f46e5; color: white; border: none; padding: 10px 20px; border-radius: 8px; font-weight: 600; cursor: pointer; }',
  'js', 'const btn = document.querySelector("#btn");\n// Add a click event listener to update #message\n'
),
JSON_OBJECT(
  'html', '<div class="card">\n  <h2 id="message">Not clicked yet</h2>\n  <button id="btn">Click Me</button>\n</div>',
  'css', '',
  'js', 'const btn = document.querySelector("#btn");\nconst msg = document.querySelector("#message");\nbtn.addEventListener("click", () => {\n  msg.textContent = "Button Clicked!";\n});'
),
'js_test',
JSON_ARRAY(
  JSON_OBJECT('requiresHtmlSelector', '#btn', 'message', 'Keep the <button id="btn"> element in HTML.'),
  JSON_OBJECT('requiresHtmlSelector', '#message', 'message', 'Keep the <h2 id="message"> element in HTML.'),
  JSON_OBJECT('pattern', 'addEventListener\\s*\\(\\s*[''"]click[''"]', 'message', 'Use addEventListener("click", ...) on the button.'),
  JSON_OBJECT('pattern', '(textContent|innerText|innerHTML)\\s*=', 'message', 'Update the message text inside your click handler.')
));

-- -----------------------------------------------------------------------------
-- 8. QUIZZES (All 3 Courses)
-- -----------------------------------------------------------------------------
INSERT INTO quizzes (id, course_id, title, description, pass_mark, time_limit_minutes) VALUES
(1, 1, 'HTML5 Web Development Certification Exam', 'Comprehensive evaluation of HTML5 document syntax, semantic tags, accessibility, and client sandboxing principles.', 80, 15),
(2, 2, 'CSS3 Styling & Layout Certification Exam', 'Assessment covering CSS Box Model, selectors, Flexbox alignment, and responsive CSS Grid architectures.', 80, 15),
(3, 3, 'JavaScript & DOM Mastery Certification Exam', 'Assessment covering JavaScript functions, DOM querying, event listeners, and safe sandboxed execution.', 80, 15);

-- -----------------------------------------------------------------------------
-- 9. QUESTIONS
-- -----------------------------------------------------------------------------
INSERT INTO questions (id, quiz_id, type, prompt, correct_text, points, position) VALUES
-- Quiz 1: HTML5
(1, 1, 'multiple_choice', 'What does the HTML acronym stand for?', NULL, 1, 1),
(2, 1, 'multiple_choice', 'Which HTML element is the recommended semantic container for the main unique content of a document?', NULL, 1, 2),
(3, 1, 'true_false', 'An <iframe> element configured with sandbox="allow-scripts" without "allow-same-origin" is blocked from reading the parent window''s localStorage.', NULL, 1, 3),
(4, 1, 'multiple_choice', 'Which HTML attribute specifies an alternate text for an image if the image cannot be displayed?', NULL, 1, 4),
(5, 1, 'multiple_choice', 'Why should learner JavaScript code be executed inside an isolated client iframe rather than on a Node.js server?', NULL, 1, 5),

-- Quiz 2: CSS3
(6, 2, 'multiple_choice', 'Which CSS property adds transparent spacing INSIDE an element between its content and its border?', NULL, 1, 1),
(7, 2, 'multiple_choice', 'Which CSS property activates a Flexbox layout on a parent container?', NULL, 1, 2),
(8, 2, 'multiple_choice', 'In Flexbox, which property aligns child items along the horizontal main axis by default?', NULL, 1, 3),
(9, 2, 'true_false', 'CSS Grid allows defining both rows and columns in a two-dimensional layout.', NULL, 1, 4),
(10, 2, 'multiple_choice', 'Which CSS unit stands for one fraction of available space inside a CSS Grid track?', NULL, 1, 5),

-- Quiz 3: JavaScript
(11, 3, 'multiple_choice', 'Which keyword declares a block-scoped variable whose reference cannot be reassigned?', NULL, 1, 1),
(12, 3, 'multiple_choice', 'Which DOM method returns the first element matching a given CSS selector?', NULL, 1, 2),
(13, 3, 'multiple_choice', 'Which method attaches an event handler (such as "click") to a DOM element without overwriting existing handlers?', NULL, 1, 3),
(14, 3, 'true_false', 'Setting element.textContent parses the string as HTML markup and executes embedded script tags.', NULL, 1, 4),
(15, 3, 'multiple_choice', 'How does a sandboxed iframe safely send console.log output back to the parent React application?', NULL, 1, 5);

-- -----------------------------------------------------------------------------
-- 10. QUESTION_OPTIONS
-- -----------------------------------------------------------------------------
-- Quiz 1 Options
INSERT INTO question_options (question_id, label, is_correct) VALUES
(1, 'HyperText Markup Language', TRUE),
(1, 'High-Tech Modern Language', FALSE),
(1, 'Hyperlink and Text Management Language', FALSE),
(1, 'Home Tool Markup Language', FALSE),

(2, '<main>', TRUE),
(2, '<content>', FALSE),
(2, '<section-body>', FALSE),
(2, '<container>', FALSE),

(3, 'True (The browser treats it as a unique opaque origin, blocking token and storage access)', TRUE),
(3, 'False (The iframe always shares parent cookies and localStorage)', FALSE),

(4, 'alt', TRUE),
(4, 'title', FALSE),
(4, 'caption', FALSE),
(4, 'description', FALSE),

(5, 'To eliminate Remote Code Execution (RCE) and infinite loop Denial of Service (DoS) risks on the server.', TRUE),
(5, 'Because servers cannot execute JavaScript.', FALSE),
(5, 'To make database queries faster.', FALSE),
(5, 'Because iframes automatically compile code to WebAssembly.', FALSE),

-- Quiz 2 Options
(6, 'padding', TRUE),
(6, 'margin', FALSE),
(6, 'border-spacing', FALSE),
(6, 'outline-offset', FALSE),

(7, 'display: flex', TRUE),
(7, 'layout: flexbox', FALSE),
(7, 'position: flex', FALSE),
(7, 'flex: container', FALSE),

(8, 'justify-content', TRUE),
(8, 'align-content', FALSE),
(8, 'vertical-align', FALSE),
(8, 'text-justify', FALSE),

(9, 'True', TRUE),
(9, 'False', FALSE),

(10, 'fr (e.g., 1fr)', TRUE),
(10, 'px (e.g., 1px)', FALSE),
(10, 'em (e.g., 1em)', FALSE),
(10, 'vh (e.g., 1vh)', FALSE),

-- Quiz 3 Options
(11, 'const', TRUE),
(11, 'var', FALSE),
(11, 'let', FALSE),
(11, 'static', FALSE),

(12, 'document.querySelector()', TRUE),
(12, 'document.findElements()', FALSE),
(12, 'document.getCssNode()', FALSE),
(12, 'window.select()', FALSE),

(13, 'element.addEventListener()', TRUE),
(13, 'element.listenEvent()', FALSE),
(13, 'element.attachHook()', FALSE),
(13, 'element.subscribe()', FALSE),

(14, 'False (textContent treats input strictly as plain text, preventing XSS)', TRUE),
(14, 'True (textContent always renders HTML tags)', FALSE),

(15, 'Using window.parent.postMessage() listened to by a host message event listener', TRUE),
(15, 'By writing logs directly to parent localStorage', FALSE),
(15, 'By opening a raw MySQL TCP socket from the browser', FALSE),
(15, 'By mutating parent window global variables directly', FALSE);

-- -----------------------------------------------------------------------------
-- 11. ENROLLMENTS & SAMPLE PROGRESS (Student 3 enrolled in Course 1)
-- -----------------------------------------------------------------------------
INSERT INTO enrollments (id, user_id, course_id, last_lesson_id) VALUES
(1, 3, 1, 1);

-- -----------------------------------------------------------------------------
-- 12. SAMPLE COURSE REVIEW (Authentic Learner Feedback)
-- -----------------------------------------------------------------------------
INSERT INTO course_reviews (course_id, user_id, rating, comment) VALUES
(1, 3, 5, 'Clean explanations and the live sandbox editor makes practicing HTML5 tags effortless.');

-- -----------------------------------------------------------------------------
-- 13. PLATFORM_SETTINGS (Dynamic Admin-Managed Configuration)
-- -----------------------------------------------------------------------------
INSERT INTO platform_settings (setting_key, setting_value, setting_group, label, setting_type) VALUES
('site_name', 'CodeLearn', 'branding', 'Platform Brand Name', 'text'),
('site_badge', 'Pro', 'branding', 'Header Brand Badge (leave blank to hide)', 'text'),
('site_tagline', 'Interactive Browser Coding & Certification Platform', 'branding', 'Footer Tagline', 'text'),
('footer_copyright', '© 2026 CodeLearn. All rights reserved.', 'branding', 'Footer Copyright Text', 'text'),
('github_url', '', 'branding', 'Optional GitHub / Docs URL (shown in Footer if set)', 'url'),

('hero_badge', 'Sandboxed browser execution · Automatic checking · QR certificates', 'homepage', 'Hero Top Pill Text', 'text'),
('hero_title', 'Code it. Run it. Get certified.', 'homepage', 'Homepage Hero Headline', 'text'),
('hero_subtitle', 'The hands-on way to learn HTML, CSS and JavaScript, with feedback on every exercise.', 'homepage', 'Homepage Hero Subtitle', 'textarea'),
('hero_cta_primary', 'Browse curriculum', 'homepage', 'Hero Primary CTA Label', 'text'),
('hero_cta_secondary', 'Try live sandbox', 'homepage', 'Hero Secondary CTA Label', 'text'),
('hero_bg_color', '#080c1c', 'homepage', 'Hero Background Color or Gradient', 'text'),
('hero_bg_image', '', 'homepage', 'Hero Background Image URL (optional)', 'url'),
('hero_bg_opacity', '55', 'homepage', 'Hero Image Visibility / Opacity (%)', 'number'),
('cta_banner_title', 'Ready to Master Modern Web Development?', 'homepage', 'Bottom CTA Title', 'text'),
('cta_banner_subtitle', 'Write code in the isolated browser editor, pass automated challenges, and earn verifiable credentials.', 'homepage', 'Bottom CTA Subtitle', 'textarea'),

('enable_hero_sandbox', 'true', 'features', 'Enable Live Interactive Sandbox on Homepage', 'boolean'),
('enable_registration', 'true', 'features', 'Allow Public Student Registration', 'boolean'),
('enable_public_verify', 'true', 'features', 'Enable Public Certificate Verification (/verify)', 'boolean'),
('enable_course_reviews', 'true', 'features', 'Enable Student Course Ratings & Reviews', 'boolean'),
('show_testimonials', 'true', 'features', 'Show Verified Learner Reviews on Homepage', 'boolean'),

('default_quiz_pass_mark', '80', 'assessment', 'Default Quiz Pass Mark (%)', 'number'),
('default_quiz_time_minutes', '15', 'assessment', 'Default Quiz Time Limit (minutes)', 'number');
