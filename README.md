<div align="center">

# 🎓 Interactive E-Learning Platform
### *Production-Grade Full-Stack Interactive Learning System (W3Schools-Inspired)*

[![Node.js](https://img.shields.io/badge/Node.js-18+-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-18+-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Express.js](https://img.shields.io/badge/Express-4.18+-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0+-4479A1?style=flat-square&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4+-06B6D4?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![Monaco Editor](https://img.shields.io/badge/Monaco_Editor-VSCode_Core-1E1E1E?style=flat-square&logo=visual-studio-code&logoColor=007ACC)](https://microsoft.github.io/monaco-editor/)

<p align="center">
  A state-of-the-art interactive coding and assessment platform featuring in-browser isolated code execution, automated rule-based DOM/CSS checking, dynamic progress tracking, and verifiable PDF certificates with QR codes.
</p>

[📘 Read Master Technical Documentation](./docs/MASTER_DOCUMENTATION.md) · [📋 Master Roadmap & Checklist](./docs/PROJECT_OVERVIEW_AND_TODOLIST.md)

</div>

---

## 🌟 Key Highlights

* 🔒 **Zero-Trust Client Sandboxing:** Executes student code inside an isolated `<iframe sandbox="allow-scripts">` (without `allow-same-origin`) to completely prevent access to tokens, local storage, or host application memory.
* 🤖 **Server-Side Exercise Auto-Checker:** Exercises are evaluated against structured JSON test criteria using **Cheerio** (DOM AST) and CSS rule parsers instead of brittle string matching.
* 📊 **Dynamic Course Progress Engine:** Progress is dynamically computed on the fly across lessons, exercises, and quizzes, preventing database synchronization errors.
* 📜 **Cryptographically Verifiable Certificates:** Automatically generates vector PDF certificates via **PDFKit** with high-resolution layout and scannable **QRCodes** pointing to `/verify/:code`.
* 👥 **Three-Tier Role-Based Access Control (RBAC):** Distinct dashboards, capabilities, and navigation for **Students**, **Instructors**, and **Administrators**.

---

## 🏗️ System Architecture

```
                                  +------------------------------+
                                  |   Client Browser (React)     |
                                  +--------------+---------------+
                                                 |
                       +-------------------------+-------------------------+
                       |                                                   |
              REST API Calls (HTTPS / JSON)                       Learner Code Execution
                       |                                                   |
                       v                                                   v
         +----------------------------+                          +--------------------+
         | Node.js + Express REST API |                          |  Sandboxed <iframe>|
         +-------------+--------------+                          |   (No Same-Origin) |
                       |                                         +--------------------+
        +--------------+--------------+
        |                             |
        v                             v
+---------------+             +----------------+
| MySQL Database|             | Cloud / Static |
|  (19 Tables)  |             |  Asset Storage |
+---------------+             +----------------+
```

---

## 📁 Repository Directory Structure

```
Finalproject/
├── README.md                                  # Executive summary & quick start
├── .gitignore                                 # Git exclusions for dependencies & env
│
├── docs/                                      # 📘 Master Technical Documentation
│   ├── MASTER_DOCUMENTATION.md                # Complete system specs, threat model & API catalog
│   ├── PROJECT_OVERVIEW_AND_TODOLIST.md       # 6-phase master to-do checklist & evaluator flow
│   ├── BACKEND_ARCHITECTURE_AND_ROADMAP.md    # 19-table database schema & backend engines
│   └── FRONTEND_ARCHITECTURE_AND_ROADMAP.md   # Design system, Monaco editor & component tree
│
├── backend/                                   # Express REST API (Node.js ES Modules)
│   ├── database/                              # schema.sql (19 tables), seed.sql, migrations/
│   ├── src/
│   │   ├── config/                            # MySQL2 pool & application config
│   │   ├── controllers/                       # Auth, course, exercise, quiz, cert controllers
│   │   ├── middleware/                        # Auth verification, RBAC, error handlers
│   │   ├── models/                            # Data access layer
│   │   ├── routes/                            # Route handlers (/api/*)
│   │   ├── services/                          # exerciseChecker, gradingService, certificateService
│   │   └── utils/                             # JWT, custom response formatter, logger
│   └── .env.example
│
└── frontend/                                  # ⚡ React 18+ (Vite) Single Page App
    ├── public/assets/                         # Icons, brand assets, images
    ├── src/
    │   ├── assets/                            # Styles (Tailwind) and graphics
    │   ├── components/
    │   │   ├── common/                        # Buttons, modals, cards, badges, loaders
    │   │   ├── editor/                        # Monaco editor, SandboxedIframe, ConsoleDrawer
    │   │   ├── layout/                        # Navbar, footer, collapsible sidebar
    │   │   └── routing/                       # ProtectedRoute & PublicRoute
    │   ├── context/                           # AuthContext & theme state
    │   ├── hooks/                             # Custom React hooks (useAuth, useConsole, etc.)
    │   ├── pages/                             # Public, Auth, Student, Instructor & Admin pages
    │   ├── services/                          # Axios API clients
    │   └── utils/                             # sandboxedRunner, formatters, validators
    └── .env.example
```

---

## ⚡ Quick Start

### 1. Database
```bash
mysql -u root -p
CREATE DATABASE elearning_platform;
USE elearning_platform;
SOURCE backend/database/schema.sql;
SOURCE backend/database/seed.sql;
```

### 2. Backend API
```bash
cd backend
cp .env.example .env
npm install
npm run dev
# Running on http://localhost:5000
```

### 3. Frontend Client
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
# Running on http://localhost:5173
```

---

## 📚 In-Depth Technical References

* 📖 **[Master System Architecture & Threat Model](docs/MASTER_DOCUMENTATION.md)**
* 🗄️ **[Database Specification (19 Relational Tables)](docs/BACKEND_ARCHITECTURE_AND_ROADMAP.md#2-database-schema-specification-19-normalized-tables)**
* 🖥️ **[Monaco Editor & Sandboxed Iframe Blueprint](docs/FRONTEND_ARCHITECTURE_AND_ROADMAP.md#3-mandatory-core-feature-in-depth-technical-specification)**
* 🎯 **[10-Minute Evaluator Presentation Guide](docs/PROJECT_OVERVIEW_AND_TODOLIST.md#5-defense--evaluator-presentation-guide)**
