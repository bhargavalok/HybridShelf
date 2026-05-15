-- ================================================
-- HYBRID LIBRARY MANAGEMENT SYSTEM - DB SETUP
-- Run this in MySQL Workbench or mysql CLI:
--   mysql -u root -p < setup.sql
-- NOTE: This drops existing tables for a clean schema upgrade.
-- ================================================

CREATE DATABASE IF NOT EXISTS library_db;
USE library_db;

-- Drop in reverse foreign-key order
DROP TABLE IF EXISTS borrow_requests;
DROP TABLE IF EXISTS borrow_records;
DROP TABLE IF EXISTS books;
DROP TABLE IF EXISTS users;

-- USERS TABLE
CREATE TABLE users (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100)   NOT NULL,
  email      VARCHAR(100)   NOT NULL UNIQUE,
  password   VARCHAR(255)   NOT NULL,
  role       ENUM('student','librarian') DEFAULT 'student',
  branch     VARCHAR(100)   DEFAULT '',
  semester   INT            DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- BOOKS TABLE
CREATE TABLE books (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(200)  NOT NULL,
  author      VARCHAR(100)  NOT NULL,
  genre       VARCHAR(50)   DEFAULT '',
  isbn        VARCHAR(20)   DEFAULT '',
  year        INT,
  description TEXT,
  copies      INT           DEFAULT 1,
  added_at    DATETIME      DEFAULT CURRENT_TIMESTAMP
);

-- BORROW RECORDS TABLE
CREATE TABLE borrow_records (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT           NOT NULL,
  book_id     INT           NOT NULL,
  borrowed_at DATETIME      DEFAULT CURRENT_TIMESTAMP,
  due_date    DATETIME      NOT NULL,
  returned_at DATETIME,
  fine_amount DECIMAL(10,2) DEFAULT 0.00,
  fine_paid   BOOLEAN       DEFAULT FALSE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
);

-- BORROW REQUESTS TABLE (new: student requests, librarian approves)
CREATE TABLE borrow_requests (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT           NOT NULL,
  book_id      INT           NOT NULL,
  status       ENUM('pending','approved','rejected') DEFAULT 'pending',
  requested_at DATETIME      DEFAULT CURRENT_TIMESTAMP,
  responded_at DATETIME,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE
);

-- ================================================
-- SAMPLE DATA (optional, comment out if not needed)
-- ================================================

-- Sample books
INSERT IGNORE INTO books (title, author, genre, year, description, copies) VALUES
('The Pragmatic Programmer', 'Andrew Hunt', 'Technology', 1999, 'A guide to writing clean, flexible code.', 3),
('Introduction to Algorithms', 'Thomas Cormen', 'Computer Science', 2009, 'The definitive book on algorithms and data structures.', 2),
('Sapiens', 'Yuval Noah Harari', 'History', 2011, 'A brief history of humankind.', 4),
('Clean Code', 'Robert C. Martin', 'Technology', 2008, 'Best practices for writing readable, maintainable code.', 2),
('The Great Gatsby', 'F. Scott Fitzgerald', 'Fiction', 1925, 'A classic American novel of the Jazz Age.', 5),
('Atomic Habits', 'James Clear', 'Self-Help', 2018, 'How tiny changes produce remarkable results.', 3);

SELECT 'Setup complete! Database library_db is ready.' AS status;

-- ================================================
-- MIGRATION: Run this if your DB already exists
-- (adds fine_paid column without wiping data)
-- ================================================
-- ALTER TABLE borrow_records ADD COLUMN IF NOT EXISTS fine_paid BOOLEAN DEFAULT FALSE;
