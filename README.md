# 🗂️ HybridShelf
### *Every Book. Every Borrower. One Place.*

> A full-stack **Hybrid Library Management System** built as a DBMS mini-project using **Node.js + Express**, **MySQL**, and **MongoDB**. Designed to solve real-world college library problems — borrow tracking, fine calculation, notice boards, and secure role-based access.

---

## 📌 Table of Contents

1. [Project Overview](#-project-overview)
2. [Real-World Problem Solved](#-real-world-problem-solved)
3. [Tech Stack](#-tech-stack)
4. [Why Hybrid? (SQL + NoSQL)](#-why-hybrid-sql--nosql)
5. [Features](#-features)
6. [Project Structure](#-project-structure)
7. [Database Schema](#-database-schema)
8. [API Endpoints](#-api-endpoints)
9. [Frontend UI](#-frontend-ui)
10. [Security](#-security)
11. [Setup & Installation](#-setup--installation)
12. [How to Use](#-how-to-use)
13. [Sample Data](#-sample-data)
14. [Environment Details](#-environment-details)
15. [Dependencies](#-dependencies)

---

## 🎯 Project Overview

**HybridShelf** is a complete library management system for college environments. It uses a **hybrid database architecture** — structured data (users, books, borrow records) lives in **MySQL**, while flexible/unstructured data (reviews, notices) lives in **MongoDB**. This hybrid approach is the core DBMS concept demonstrated in this project.

The system supports two types of users:
- 📘 **Students** — browse books, borrow/return, leave reviews, track fines, view notices
- 📗 **Librarians** — manage books, post notices, view all active borrows across the library

---

## 🏫 Real-World Problem Solved

College libraries face these daily problems:

| Problem | How HybridShelf Solves It |
|---|---|
| No digital borrow tracking | Every borrow is logged with user, book, timestamp |
| Students forget due dates | 14-day due date shown on every borrowed book |
| Manual fine calculation | Auto-calculates ₹5/day overdue the moment book is returned |
| Lost notices on boards | Digital notice board — librarian posts, all students see instantly |
| No book availability info | Real-time copy count updated on borrow/return |
| Insecure login systems | bcrypt password hashing + JWT token authentication |
| No role separation | Students and librarians have different access levels enforced by middleware |

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Backend Runtime** | Node.js | Server-side JavaScript runtime |
| **Backend Framework** | Express.js | REST API routing and middleware |
| **Relational DB** | MySQL (via mysql2) | Users, books, borrow records |
| **Document DB** | MongoDB (via Mongoose) | Reviews, notices |
| **Authentication** | JSON Web Tokens (JWT) | Stateless token-based auth |
| **Password Security** | bcrypt | Password hashing (saltRounds = 10) |
| **Frontend** | HTML + CSS + Vanilla JS | Single-page application, no framework |
| **Fonts** | Google Fonts (Playfair Display + Inter) | Premium typography |

---

## 🔀 Why Hybrid? (SQL + NoSQL)

This project intentionally uses **two different database systems** to demonstrate their complementary strengths:

### MySQL (Relational)
Used for data that has clear structure and relationships:
- **Users** — has a defined schema, needs unique email constraint
- **Books** — structured catalog with genres, copies count, ISBNs
- **Borrow Records** — foreign keys link users ↔ books, supports JOIN queries for stats

### MongoDB (Document/NoSQL)
Used for data that is flexible or schema-less:
- **Reviews** — vary in length, may have star ratings, linked loosely to books
- **Notices** — announcements don't have rigid fields, new fields may be added anytime

> **Key DBMS Concept:** Choosing the right database for the right data type is better than forcing everything into one.

---

## ✨ Features

### 🔒 Authentication & Security
- User **registration** with email uniqueness check
- **bcrypt** password hashing (not stored as plain text)
- **JWT login** — token expires after 8 hours
- **Session persistence** — token stored in localStorage; auto-login on page refresh
- **Role-based access control** — librarian-only routes protected by middleware
- **Protected API** — every data route requires a valid token in the `Authorization` header

### 📚 Book Management
- View complete **book catalog** with title, author, genre, year, available copies
- **Color-coded genre cards** (each genre gets a unique background color)
- **Search** books by title or author (debounced for smooth UX)
- **Filter** by genre using a dropdown
- **Add books** (librarian only) with title, author, genre, ISBN, year, description, copies
- **Delete books** (librarian only) — prevents deletion if book is currently borrowed

### 📖 Borrow & Return System
- **Borrow a book** — reduces available copies by 1, creates a borrow record with a 14-day due date
- **Prevent duplicate borrow** — student cannot borrow the same book twice simultaneously
- **Return a book** — restores copy count, marks record as returned
- **Fine calculation** — ₹5 per day overdue, auto-calculated on return
- **Fine display** — shows amount owed if overdue, shown at return time

### 👤 Student Dashboard
- **Stats cards** — My Active Borrows, Total Fines Paid
- **My Books tab** — active borrows with due date, overdue badge if late
- **Return History tab** — all past borrows with return dates and any fines paid

### 🧑‍💼 Librarian Panel
- **Dashboard** — total titles, total copies, active borrows across all students
- **Add/Remove Books** from catalog
- **View All Active Borrows** — table showing all students who currently have books
- **Post/Delete Notices** on the notice board

### 📢 Notice Board
- Librarian can post announcements with a title and message
- All users can view notices (sorted newest first)
- Librarian can delete notices
- Notices stored in MongoDB — flexible, scalable

### ⭐ Reviews & Ratings
- Students can submit **star ratings (1–5)** + written review for any book
- **One review per student per book** — submitting again updates the existing review
- Reviews displayed in the book detail modal
- Stored in MongoDB (schema-less, easily extendable)

### 🔔 UI/UX Highlights
- **Toast notifications** for all actions (no browser `alert()` popups)
- **Loading states** on buttons during API calls
- **Responsive design** — works on desktop and mobile
- **Dark navy + gold color scheme** — premium school library aesthetic
- **Glassmorphism cards** with subtle hover animations
- **Playfair Display** serif font for headings (editorial feel)
- **Active nav link** highlighted automatically

---

## 📁 Project Structure

```
library-system/
│
├── backend/
│   ├── server.js              # Main Express server — all API routes
│   ├── db_mysql.js            # MySQL connection setup
│   ├── db_mongo.js            # MongoDB connection + Mongoose schemas
│   ├── setup.sql              # Run once: creates DB, tables, sample data
│   ├── package.json           # Node dependencies
│   ├── package-lock.json
│   └── middleware/
│       └── auth.js            # JWT verification + librarian role check
│
├── frontend/
│   ├── index.html             # Full single-page application (HTML structure)
│   ├── style.css              # Complete styling — theme, layout, animations
│   └── script.js             # All JavaScript — API calls, UI rendering, auth
│
└── README.md                  # This file
```

---

## 🗄️ Database Schema

### MySQL — `library_db`

#### `users` table
| Column | Type | Notes |
|---|---|---|
| id | INT AUTO_INCREMENT | Primary Key |
| name | VARCHAR(100) | Full name |
| email | VARCHAR(100) | Unique |
| password | VARCHAR(255) | bcrypt hashed |
| role | ENUM('student','librarian') | Default: student |
| created_at | DATETIME | Auto-set on insert |

#### `books` table
| Column | Type | Notes |
|---|---|---|
| id | INT AUTO_INCREMENT | Primary Key |
| title | VARCHAR(200) | Required |
| author | VARCHAR(100) | Required |
| genre | VARCHAR(50) | e.g., Fiction, Technology |
| isbn | VARCHAR(20) | Optional |
| year | INT | Publication year |
| description | TEXT | Book summary |
| copies | INT | Available copy count |
| added_at | DATETIME | Auto-set on insert |

#### `borrow_records` table
| Column | Type | Notes |
|---|---|---|
| id | INT AUTO_INCREMENT | Primary Key |
| user_id | INT | FK → users.id |
| book_id | INT | FK → books.id |
| borrowed_at | DATETIME | Auto-set |
| due_date | DATETIME | borrowed_at + 14 days |
| returned_at | DATETIME | NULL if still borrowed |
| fine_amount | DECIMAL(10,2) | ₹5/day overdue, set on return |

### MongoDB — `library_reviews` database

#### `reviews` collection
```json
{
  "bookId": "5",
  "bookTitle": "Clean Code",
  "user": "Rahul Verma",
  "userId": 3,
  "rating": 5,
  "review": "Excellent book for any developer!",
  "createdAt": "2025-03-08T10:00:00Z"
}
```

#### `notices` collection
```json
{
  "title": "Exam Week",
  "message": "Library open 24 hours during exam week.",
  "postedBy": "Anita Sharma",
  "createdAt": "2025-03-08T09:00:00Z"
}
```

---

## 🔌 API Endpoints

Base URL: `http://localhost:3000`

> All routes except `/register` and `/login` require: `Authorization: Bearer <token>` header.

### Auth
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/register` | Public | Register new user |
| POST | `/login` | Public | Login, returns JWT token |

### Books
| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/books` | All | Get all books (supports `?search=` and `?genre=`) |
| POST | `/books` | Librarian | Add a new book |
| DELETE | `/books/:id` | Librarian | Delete a book (blocked if borrowed) |
| GET | `/genres` | All | Get list of unique genres |

### Borrow & Return
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/borrow/:bookId` | Student | Borrow a book |
| PUT | `/return/:borrowId` | Student | Return a book, calculates fine |
| GET | `/my-borrows` | Student | View own borrow history |
| GET | `/all-borrows` | Librarian | View all active borrows |

### Dashboard
| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/stats` | All | Get dashboard stats |

### Reviews (MongoDB)
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/reviews` | Student | Submit/update a review |
| GET | `/reviews/:bookId` | All | Get reviews for a book |

### Notices (MongoDB)
| Method | Route | Access | Description |
|---|---|---|---|
| POST | `/notices` | Librarian | Post a new notice |
| GET | `/notices` | All | Get latest 10 notices |
| DELETE | `/notices/:id` | Librarian | Delete a notice |

---

## 🎨 Frontend UI

The frontend is a **Single Page Application (SPA)** — one HTML file dynamically shows/hides sections based on login state and user role.

### Pages / Sections
| Section | Who Sees It | Description |
|---|---|---|
| Auth Page | Public | Animated split-screen login/register |
| Dashboard | All | Stats, recent notices, activity feed |
| Book Catalog | All | Grid of book cards with search + filter |
| Book Modal | All | Book detail, borrow button, star review |
| My Books | Students | Active borrows + return history |
| Notice Board | All | Library announcements |
| Manage Panel | Librarian only | Add/delete books, post notices, view all borrows |

### Design System
- **Primary color**: `#0a1628` (dark navy)
- **Accent color**: `#D4AF37` (gold)
- **Card style**: glassmorphism with `rgba` backgrounds + backdrop blur
- **Heading font**: Playfair Display (serif, editorial)
- **Body font**: Inter (clean, modern sans-serif)
- **Animations**: fade-in on page load, hover lift on cards, slide-in toasts

---

## 🔐 Security

| Threat | Protection |
|---|---|
| Plain-text passwords | bcrypt hashing (saltRounds = 10) |
| Unauthenticated API access | JWT middleware on all data routes |
| Role escalation (student acting as librarian) | `requireLibrarian` middleware checks JWT role claim |
| SQL injection | Parameterized queries via mysql2 |
| Borrowing books already borrowed | Server-side duplicate check before every borrow |
| Deleting an actively borrowed book | Server-side check against `borrow_records` before delete |

---

## ⚙️ Setup & Installation

### Prerequisites
- [Node.js](https://nodejs.org) (v16 or higher)
- [MySQL](https://www.mysql.com/) (running locally)
- [MongoDB](https://www.mongodb.com/) (running locally on default port 27017)

### Step 1 — Clone / Navigate to Project
```bash
cd "library-system"
```

### Step 2 — Set Up MySQL Database
```bash
# Run the setup script (creates library_db, all tables, and sample books)
mysql -u root -p < backend/setup.sql
```
> Enter your MySQL password when prompted.

### Step 3 — Install Backend Dependencies
```bash
cd backend
npm install
```

### Step 4 — Start the Server
```bash
node server.js
```

You should see:
```
🚀 Server running on http://localhost:3000
✅ MySQL Connected
✅ MongoDB Connected
```

### Step 5 — Open the App
Open your browser and go to:
```
http://localhost:3000
```

---

## 📖 How to Use

### As a Student
1. Go to `http://localhost:3000` → click **Register**
2. Enter your name, email, password → Role: **Student**
3. Click **Create Account** → then **Sign In**
4. Browse the **Book Catalog** → click any book card
5. Click **Borrow This Book** (available copies must be > 0)
6. Go to **My Books** to see your borrow with due date
7. Click **Return** when done — any fine will be shown
8. Leave a **star rating + review** in the book modal

### As a Librarian
1. Register with Role: **Librarian**
2. Sign in → extra **Manage** tab appears in navigation
3. Go to **Manage** to:
   - Add new books with full details
   - Delete books (only if not currently borrowed)
   - Post library notices
   - View all currently borrowed books across all students

---

## 📦 Sample Data

The following books are pre-loaded by `setup.sql`:

| Title | Author | Genre | Copies |
|---|---|---|---|
| The Pragmatic Programmer | Andrew Hunt | Technology | 3 |
| Introduction to Algorithms | Thomas Cormen | Computer Science | 2 |
| Sapiens | Yuval Noah Harari | History | 4 |
| Clean Code | Robert C. Martin | Technology | 2 |
| The Great Gatsby | F. Scott Fitzgerald | Fiction | 5 |
| Atomic Habits | James Clear | Self-Help | 3 |

---

## 🌐 Environment Details

| Setting | Value |
|---|---|
| Server port | `3000` |
| MySQL host | `localhost` |
| MySQL database | `library_db` |
| MongoDB URI | `mongodb://127.0.0.1:27017/library_reviews` |
| JWT expiry | `8 hours` |
| Borrow period | `14 days` |
| Fine rate | `₹5 per day overdue` |
| bcrypt salt rounds | `10` |

> ⚠️ **Note:** For production deployment, move sensitive values (DB password, JWT secret) to a `.env` file and use the `dotenv` package.

---

## 📋 Dependencies

### Backend (`package.json`)
| Package | Version | Purpose |
|---|---|---|
| express | ^4.x | Web framework |
| mysql2 | ^3.x | MySQL driver with promise support |
| mongoose | ^8.x | MongoDB ODM |
| bcrypt | ^5.x | Password hashing |
| jsonwebtoken | ^9.x | JWT creation and verification |
| cors | ^2.x | Cross-Origin Resource Sharing |
| body-parser | ^1.x | Parse JSON request bodies |

### Frontend
No npm packages — pure **HTML + CSS + Vanilla JavaScript**.
- Google Fonts CDN (Playfair Display + Inter)

---

## 👨‍💻 Author

**Alok Bhargav**
DBMS Mini-Project | Hybrid Library Management System

---

## 📄 License

This project is for academic/educational purposes.
