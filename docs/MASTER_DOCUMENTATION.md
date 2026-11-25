# 📘 Interactive E-Learning Platform — Master Technical Documentation

[![Node.js Version](https://img.shields.io/badge/Node.js-v18+-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![React Version](https://img.shields.io/badge/React-v18+-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Express.js](https://img.shields.io/badge/Express.js-v4.18+-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![MySQL2](https://img.shields.io/badge/MySQL-8.0+-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4+-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Monaco Editor](https://img.shields.io/badge/Monaco_Editor-VS_Code_Core-1E1E1E?style=for-the-badge&logo=visualstudiocode&logoColor=007ACC)](https://microsoft.github.io/monaco-editor/)

---

## 📑 Table of Contents

1. [Executive Summary & Problem Statement](#1-executive-summary--problem-statement)
2. [End-to-End System Architecture](#2-end-to-end-system-architecture)
3. [Deep-Dive Core Technical Innovations](#3-deep-dive-core-technical-innovations)
   * 3.1 [Browser-Isolated Sandboxed Execution Runtime](#31-browser-isolated-sandboxed-execution-runtime)
   * 3.2 [Server-Side Automated Exercise Rule Engine](#32-server-side-automated-exercise-rule-engine)
   * 3.3 [Real-Time Dynamic Progress Aggregator](#33-real-time-dynamic-progress-aggregator)
   * 3.4 [Cryptographic PDF Certificate & Public Verification](#34-cryptographic-pdf-certificate--public-verification)
4. [Relational Database Specification (19 Normalized Tables)](#4-relational-database-specification-19-normalized-tables)
5. [Complete REST API Specification](#5-complete-rest-api-specification)
6. [Frontend UI/UX Design System & Component Hierarchy](#6-frontend-uiux-design-system--component-hierarchy)
7. [Security Hardening & Threat Mitigation Matrix](#7-security-hardening--threat-mitigation-matrix)
8. [Local Installation & Setup Guide](#8-local-installation--setup-guide)
9. [10-Minute Evaluator Demonstration & Defense Script](#9-10-minute-evaluator-demonstration--defense-script)

---

## 1. Executive Summary & Problem Statement

### 1.1 The Problem
Traditional online tutorial platforms suffer from three major design flaws:
1. **Passive Learning:** Students read static text without immediately applying concepts in a live code environment.
2. **Server-Side Security Vulnerability:** Executing student-submitted JavaScript on backend servers exposes systems to Remote Code Execution (RCE), denial-of-service infinite loops (`while(true){}`), and credential exfiltration.
3. **Manual or Brittle Grading:** Exercises graded with primitive string matching fail when students format code differently, while manual grading does not scale.

### 1.2 The Solution
The **Interactive E-Learning Platform** is a full-stack, client-ready web platform inspired by the simplicity of W3Schools, upgraded with modern SaaS engineering standards:
* **Zero-Trust Client Sandboxing:** Code runs strictly within an isolated browser `<iframe>` with `sandbox="allow-scripts"` and **no** `allow-same-origin`, preventing access to session cookies, JWTs, or local storage.
* **Deterministic Rule-Based Auto-Checking:** Server parses submitted HTML into a DOM tree using **Cheerio** and analyzes CSS declarations with structural validators, grading structural correctness regardless of whitespace.
* **Tamper-Proof Credentials:** Issues vector PDF certificates with dynamic QR codes linking to public verification routes (`/verify/:code`).

```
                THE ULTIMATE EVALUATOR SUCCESS PATH
   ┌──────────┐      ┌────────┐      ┌──────────────┐      ┌──────────────┐
   │ Register │ ───> │ Enroll │ ───> │ Study Lesson │ ───> │ Execute Code │
   └──────────┘      └────────┘      └──────────────┘      └──────────────┘
                                                                   │
   ┌──────────────────────┐      ┌───────────┐      ┌──────────────┘
   │ Verifiable Cert (QR) │ <─── │ Pass Quiz │ <─── │ Pass Exercise│
   └──────────────────────┘      └───────────┘      └──────────────┘
```

---

## 2. End-to-End System Architecture

```mermaid
flowchart TD
    subgraph Client["Client Tier (React 18 + Vite + Tailwind)"]
        UI["React SPA & Router v6"]
        Monaco["Monaco Multi-Tab Editor (HTML/CSS/JS)"]
        Sandbox["Sandboxed &lt;iframe&gt; (No Same-Origin)"]
        ConsoleUI["Custom Terminal Drawer (postMessage)"]
        Monaco -->|Inject Doc| Sandbox
        Sandbox -->|postMessage Logs| ConsoleUI
    end

    subgraph Backend["Backend Tier (Node.js + Express ES Modules)"]
        MW["Security Middleware (Helmet, CORS, Rate-Limit, JWT)"]
        Router["Express Router (/api/*)"]
        Controllers["Controllers Layer"]
        subgraph Engines["Core Logic Engines"]
            Checker["Exercise Auto-Checker (Cheerio & PostCSS)"]
            Progress["Dynamic Progress Engine"]
            QuizEngine["Server-Side Quiz Auto-Grader"]
            CertGen["PDFKit & QR Vector Certificate Generator"]
        end
        MW --> Router --> Controllers --> Engines
    end

    subgraph Data["Database Tier (MySQL 8.0)"]
        Pool["MySQL2 Connection Pool"]
        DB[("19 Relational Tables (InnoDB, Foreign Keys)")]
        Pool --> DB
    end

    UI -->|HTTPS / JSON API Calls| MW
    Engines --> Pool
```

---

## 3. Deep-Dive Core Technical Innovations

### 3.1 Browser-Isolated Sandboxed Execution Runtime

Executing learner-submitted code in the browser must never compromise the host React application:
* **Sandbox Configuration:** `<iframe sandbox="allow-scripts">` deliberately omits `allow-same-origin`.
* **Security Guarantee:** The iframe is treated as an opaque, unique origin (`null`). Any attempt by learner code to execute `window.parent.localStorage`, read authentication tokens, or access host DOM elements throws a fatal browser SecurityError.
* **Console Redirection:** A lightweight interceptor overrides `console.log`, `console.error`, and `console.warn` inside the iframe and dispatches serialized payloads to the parent window via `window.parent.postMessage({ type: 'CONSOLE_LOG', data }, '*')`.

```javascript
// Document Assembler Utility
export function generatePreviewDoc(html, css, js) {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <style>${css}</style>
        <script>
          (function() {
            const send = (type, data) => window.parent.postMessage({ type, data }, '*');
            console.log = (...args) => send('CONSOLE_LOG', args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
            console.error = (...args) => send('CONSOLE_ERROR', args.join(' '));
            window.onerror = (msg, src, line) => send('CONSOLE_ERROR', msg + ' (Line ' + line + ')');
          })();
        <\/script>
      </head>
      <body>
        ${html}
        <script>
          try { ${js} } catch (err) { console.error(err.message); }
        <\/script>
      </body>
    </html>
  `;
}
```

### 3.2 Server-Side Automated Exercise Rule Engine

Exercises are defined by structured JSON `check_rules` stored in the database. When a student submits code, the backend evaluates the rules without client trust:

| Rule Type | Evaluation Technology | Verification Capability | Example Rule Check |
| :--- | :--- | :--- | :--- |
| **`html_structure`** | `cheerio` AST parser | Validates required tags, counts, attributes, and nesting | Verify `<form>` has `<input type="email">` and `<button type="submit">` |
| **`css_rule`** | `postcss` / AST parser | Validates selector declarations and expected property values | Verify `.container` contains `display: flex; justify-content: center;` |
| **`text_match`** | Normalized Regex | Pattern match ignoring formatting whitespace | Regex matching target semantic statements |
| **`js_test`** | Client sandbox assertions | Functional test cases and return assertions | Verify `calculateTotal([10, 20])` returns `30` |

### 3.3 Real-Time Dynamic Progress Aggregator

To eliminate desynchronization bugs caused by static database counter columns, progress is calculated dynamically upon request:

$$\text{Progress} = \left( \frac{\text{Completed Lessons}}{\text{Total Lessons}} \times 60\% \right) + \left( \frac{\text{Passed Exercises}}{\text{Total Exercises}} \times 20\% \right) + \left( \text{Quiz Passed} \times 20\% \right)$$

### 3.4 Cryptographic PDF Certificate & Public Verification

1. **Eligibility Gate:** Backend ensures 100% of lessons are completed, all exercises are passed, and a passing quiz score ($\ge 80\%$) exists.
2. **Cryptographic ID:** Generates a collision-resistant unique certificate identifier: `CERT-<YEAR>-<UUID8>`.
3. **Dynamic Vector PDF:** Generated in-memory via `PDFKit` with high-resolution layout, official seal, student name, course metadata, and an embedded `QRCode` linking to `https://<DOMAIN>/verify/:code`.
4. **Public Zero-Auth Verification:** Anyone visiting `/verify/:code` can independently verify authenticity.

---

## 4. Relational Database Specification (19 Normalized Tables)

All tables use **InnoDB**, **UTF8MB4**, explicit foreign key constraints with `ON DELETE CASCADE` where appropriate, and indexed lookup columns.

```mermaid
erDiagram
    roles ||--o{ users : "assigns"
    users ||--o{ password_resets : "requests"
    users ||--o{ enrollments : "registers"
    users ||--o{ lesson_progress : "completes"
    users ||--o{ exercise_submissions : "submits"
    users ||--o{ quiz_attempts : "takes"
    users ||--o{ course_reviews : "writes"
    categories ||--o{ courses : "classifies"
    users ||--o{ courses : "authors"
    courses ||--o{ course_modules : "contains"
    course_modules ||--o{ lessons : "contains"
    lessons ||--o{ materials : "attaches"
    lessons ||--o{ exercises : "tests"
    courses ||--o{ quizzes : "assesses"
    quizzes ||--o{ questions : "contains"
    questions ||--o{ question_options : "offers"
    quiz_attempts ||--o{ quiz_answers : "records"
    enrollments ||--o| certificates : "earns"
```

### Table Directory

| # | Table Name | Primary Key | Foreign Keys | Key Responsibilities |
| :---: | :--- | :--- | :--- | :--- |
| **1** | `roles` | `id` | None | System roles: `'student'`, `'instructor'`, `'admin'` |
| **2** | `users` | `id` | `role_id` $\rightarrow$ `roles(id)` | Profile, email (UNIQUE), bcrypt password hash |
| **3** | `password_resets` | `id` | `user_id` $\rightarrow$ `users(id)` | Password reset tokens with expiration timestamps |
| **4** | `categories` | `id` | None | Course classification (HTML, CSS, JavaScript) |
| **5** | `courses` | `id` | `instructor_id`, `category_id` | Metadata, level (`beginner`, `intermediate`, `advanced`), status (`draft`, `published`) |
| **6** | `course_modules` | `id` | `course_id` $\rightarrow$ `courses(id)` | Sequential curriculum modules with `position` ordering |
| **7** | `lessons` | `id` | `module_id` $\rightarrow$ `course_modules(id)` | Markdown content, starter code JSON, position |
| **8** | `materials` | `id` | `lesson_id` $\rightarrow$ `lessons(id)` | External references, PDFs, downloadable assets |
| **9** | `enrollments` | `id` | `user_id`, `course_id`, `last_lesson_id` | Student course enrollments (UNIQUE user + course) |
| **10** | `lesson_progress` | `id` | `user_id`, `lesson_id` | Completed lessons (UNIQUE user + lesson) |
| **11** | `exercises` | `id` | `lesson_id` $\rightarrow$ `lessons(id)` | `check_type` (`html_structure`, `css_rule`, `text_match`), JSON `check_rules` |
| **12** | `exercise_submissions` | `id` | `exercise_id`, `user_id` | Submitted code, boolean `passed`, JSON feedback report |
| **13** | `quizzes` | `id` | `course_id` $\rightarrow$ `courses(id)` | `pass_mark` percentage, `time_limit_minutes` |
| **14** | `questions` | `id` | `quiz_id` $\rightarrow$ `quizzes(id)` | Type (`multiple_choice`, `true_false`, `short_answer`), points |
| **15** | `question_options` | `id` | `question_id` $\rightarrow$ `questions(id)` | Option text, boolean `is_correct` (hidden from student queries) |
| **16** | `quiz_attempts` | `id` | `quiz_id`, `user_id` | Calculated score percentage, pass/fail boolean, time stamps |
| **17** | `quiz_answers` | `id` | `attempt_id`, `question_id` | Student submitted option or text, correctness flag |
| **18** | `certificates` | `id` | `enrollment_id` $\rightarrow$ `enrollments(id)` | Unique certificate alphanumeric code, issue timestamp |
| **19** | `course_reviews` | `id` | `course_id`, `user_id` | Rating (1-5 scale) and student testimonials |

---

## 5. Complete REST API Specification

### 5.1 Authentication (`/api/auth`)
* `POST /api/auth/register` — Create student account (validates email, hashes password with bcrypt $\ge 10$).
* `POST /api/auth/login` — Authenticate credentials, return user info and signed JWT token.
* `POST /api/auth/forgot-password` — Generate password reset token.
* `POST /api/auth/reset-password` — Update password using verified token.
* `GET /api/users/me` — Return authenticated user profile.
* `PUT /api/users/me` — Update name, profile avatar.

### 5.2 Course Catalog & Management (`/api/courses`)
* `GET /api/courses` — Search, filter by category/level, paginated public courses.
* `GET /api/courses/:id` — Course syllabus, modules, and public lesson outline.
* `POST /api/courses` — Create new course (`Instructor` or `Admin` role required).
* `PUT /api/courses/:id` — Update course details or publish status.
* `DELETE /api/courses/:id` — Remove course and cascade delete curriculum.

### 5.3 Curriculum Management (`/api/courses/:id/modules`, `/api/modules/:id/lessons`)
* `POST /api/courses/:id/modules` — Add sequential module.
* `POST /api/modules/:id/lessons` — Create lesson with Markdown content and starter code.
* `PUT /api/lessons/:id` — Edit lesson content and position.
* `POST /api/lessons/:id/complete` — Mark lesson completed for the student.

### 5.4 Exercises & Auto-Evaluation (`/api/exercises`)
* `GET /api/exercises/:id` — Get instructions, starter code, and hints.
* `POST /api/exercises/:id/submit` — Submit learner code payload. Evaluated server-side via Cheerio/PostCSS. Returns `{ passed: boolean, feedback: string[] }`.

### 5.5 Quizzes & Examination (`/api/quizzes`)
* `GET /api/quizzes/:id` — Fetch quiz questions (correct answers omitted).
* `POST /api/quizzes/:id/attempts` — Start new timed exam attempt.
* `POST /api/attempts/:id/submit` — Submit answers, calculate score, record pass/fail.

### 5.6 Certificates & Public Verification (`/api/certificates`, `/api/verify`)
* `POST /api/courses/:id/certificate` — Verify eligibility checklist and mint certificate.
* `GET /api/certificates/:code/pdf` — Stream generated vector PDF certificate.
* `GET /api/verify/:code` — Public endpoint returning student name, course title, and issue date.

### 5.7 Admin Console (`/api/admin`)
* `GET /api/admin/stats` — Platform aggregates (total students, active enrollments, certificates).
* `GET /api/admin/users` — User management directory.
* `PATCH /api/admin/users/:id/role` — Update user permission role (`student`, `instructor`, `admin`).

---

## 6. Frontend UI/UX Design System & Component Hierarchy

### 6.1 Brand Identity & Color Tokens

```
Primary (Indigo)      #4F46E5   Tailwind: indigo-600   Main actions, active lesson, primary links
Accent (Amber)        #F59E0B   Tailwind: amber-500    Run Code action button, warning badges, streaks
Success (Emerald)     #16A34A   Tailwind: emerald-600  Test passed checkmark, passing score alerts
Error (Crimson)       #DC2626   Tailwind: red-600      Failed test rule, validation errors
Surfaces              #F8FAFC   Tailwind: slate-50     Application main surface
Editor Surfaces       #0F172A   Tailwind: slate-900    Monaco workspace, terminal console drawer
```

### 6.2 Component Hierarchy

```
App Root (BrowserRouter, AuthProvider)
├── Navigation (Navbar, Mobile Drawer, Footer)
├── Role-Based Protected Routes
│   ├── Student Learning Portal
│   │   ├── LessonWorkspacePage (Collapsible Module Tree + Markdown Viewer)
│   │   ├── ExerciseEditorPage
│   │   │   ├── MultiTabMonacoEditor (HTML, CSS, JS)
│   │   │   ├── ActionToolbar (Run [Amber], Reset, Submit [Indigo])
│   │   │   ├── SandboxedIframePreview
│   │   │   ├── ConsoleOutputDrawer (Virtual stdout stream)
│   │   │   └── TestResultsPanel (Rule diagnostics)
│   │   └── QuizTakingPage (Countdown timer, question paginator)
│   ├── Instructor Studio
│   │   ├── CourseEditor & Module Organizer
│   │   ├── LessonBuilder (Split-screen markdown editor)
│   │   ├── ExerciseRuleBuilder (Visual rule builder)
│   │   └── QuizManager
│   └── Admin Governance Console
│       ├── Metrics & Activity Overview
│       ├── User Management Table
│       └── Certificate Audit Log
```

---

## 7. Security Hardening & Threat Mitigation Matrix

| Security Threat | Attack Vector | Mitigation Architecture in This Platform |
| :--- | :--- | :--- |
| **Remote Code Execution (RCE)** | Student writes malicious JavaScript (`process.exit()`, filesystem tampering) | **Zero Server Execution.** Code executes strictly on the client inside an isolated browser iframe. |
| **Cross-Site Scripting / Token Theft** | Student code accesses `localStorage` to steal JWTs | Iframe uses `sandbox="allow-scripts"` **without** `allow-same-origin`. The browser isolates storage completely. |
| **Infinite Loop / Denial of Service** | Student writes `while(true){}` freezing the app | Only the isolated iframe freezes. The parent React app remains responsive; student can click "Reset Code". |
| **SQL Injection** | Malicious payloads injected into course search or login fields | 100% of MySQL queries use prepared statements with parameter placeholders (`?`). |
| **Credential Cracking** | Brute-force attacks against authentication endpoints | `express-rate-limit` throttles auth endpoints; passwords hashed with `bcrypt` (cost factor $\ge 10$). |
| **Exam Cheating / Answer Leakage** | Inspecting quiz API payload via browser Network DevTools | Quiz delivery endpoint explicitly omits `is_correct` flags; grading is strictly calculated on the server. |

---

## 8. Local Installation & Setup Guide

### 8.1 Prerequisites
* Node.js v18 or higher installed.
* MySQL Server 8.0+ running locally or in Docker.
* Git Bash or PowerShell.

### 8.2 Database Setup
1. Log into your MySQL instance:
   ```bash
   mysql -u root -p
   ```
2. Create database and load the schema & seed data:
   ```sql
   CREATE DATABASE elearning_platform CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   USE elearning_platform;
   SOURCE backend/database/schema.sql;
   SOURCE backend/database/seed.sql;
   ```

### 8.3 Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   npm install
   ```
2. Copy environment template and configure:
   ```bash
   cp .env.example .env
   ```
3. Start the backend development server:
   ```bash
   npm run dev
   ```
   *Server boots on `http://localhost:5000`.*

### 8.4 Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   npm install
   ```
2. Copy environment template:
   ```bash
   cp .env.example .env
   ```
3. Start Vite dev server:
   ```bash
   npm run dev
   ```
   *Application loads at `http://localhost:5173`.*

---

## 9. 10-Minute Evaluator Demonstration & Defense Script

| Minute | Stage | Demonstration Actions & Script |
| :---: | :--- | :--- |
| **00:00 - 01:30** | **Executive Intro** | Introduce the problem statement, highlight the 3 user roles, and outline the 2 core technical breakthroughs: client-side iframe sandboxing and automated rule-based evaluation. |
| **01:30 - 03:30** | **Instructor Studio** | Log in as an Instructor. Showcase course creation, module ordering, and building an exercise with structured JSON `check_rules`. |
| **03:30 - 05:30** | **Student Learning Flow** | Register a new student account. Enroll in the HTML track. Navigate the collapsible syllabus sidebar and complete reading lessons. |
| **05:30 - 07:30** | **Editor & Auto-Checker** | Open the Monaco workspace. Write HTML/CSS. Hit **Run** (show sandboxed preview and console logs). Hit **Submit** intentionally with an error to show diagnostic feedback. Fix the error, re-submit, and display the passing checkmark. |
| **07:30 - 09:00** | **Quiz & Certificate** | Take the course assessment quiz. Demonstrate server-side auto-grading. Trigger certificate generation. View the vector PDF with the scannable QR code. |
| **09:00 - 10:00** | **Public Verification & Admin** | Open an incognito browser window, visit `/verify/:code`, and demonstrate instant public verification. Conclude with the Admin dashboard statistics. |

