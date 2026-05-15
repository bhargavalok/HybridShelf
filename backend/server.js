const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const path = require("path");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("./db_mysql");
const { verifyToken, requireLibrarian, SECRET } = require("./middleware/auth");

let Review, Notice;
try {
    const mongo = require("./db_mongo");
    Review = mongo.Review;
    Notice = mongo.Notice;
} catch {
    Review = null;
    Notice = null;
}

const app = express();
app.use(cors());
app.use(bodyParser.json());
// Serve frontend from /frontend directory
app.use(express.static(path.join(__dirname, "../frontend")));

// ─────────────────────────────────────────
// AUTH ROUTES
// ─────────────────────────────────────────

// REGISTER
app.post("/register", async (req, res) => {
    const { name, email, password, role, branch, semester } = req.body;
    if (!name || !email || !password) return res.json({ success: false, message: "All fields required" });

    // Check if email already exists
    db.query("SELECT id FROM users WHERE email = ?", [email], async (err, rows) => {
        if (rows && rows.length > 0) return res.json({ success: false, message: "Email already registered" });

        try {
            const hashed = await bcrypt.hash(password, 10);
            db.query(
                "INSERT INTO users (name, email, password, role, branch, semester) VALUES (?, ?, ?, ?, ?, ?)",
                [name, email, hashed, role || "student", branch || "", semester || null],
                (err2) => {
                    if (err2) return res.json({ success: false, message: "Registration failed" });
                    res.json({ success: true, message: "Registered successfully" });
                }
            );
        } catch (e) {
            res.json({ success: false, message: "Server error" });
        }
    });
});

// LOGIN
app.post("/login", (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) return res.json({ success: false, message: "Email and password required" });

    db.query("SELECT * FROM users WHERE email = ?", [email], async (err, rows) => {
        if (!rows || rows.length === 0) return res.json({ success: false, message: "User not found" });
        const user = rows[0];
        const match = await bcrypt.compare(password, user.password);
        if (!match) return res.json({ success: false, message: "Incorrect password" });

        const token = jwt.sign({ id: user.id, name: user.name, role: user.role, email: user.email }, SECRET, { expiresIn: "8h" });
        res.json({ success: true, token, user: { id: user.id, name: user.name, role: user.role, email: user.email } });
    });
});

// ─────────────────────────────────────────
// STUDENT LIST (LIBRARIAN ONLY)
// ─────────────────────────────────────────

app.get("/students", verifyToken, requireLibrarian, (req, res) => {
    db.query(
        "SELECT id, name, email, branch, semester, created_at FROM users WHERE role = 'student' ORDER BY name ASC",
        (err, result) => {
            if (err) return res.json([]);
            res.json(result);
        }
    );
});

// ─────────────────────────────────────────
// BOOK ROUTES
// ─────────────────────────────────────────

// GET ALL BOOKS (with optional search & genre filter)
app.get("/books", verifyToken, (req, res) => {
    const { search, genre } = req.query;
    let sql = "SELECT * FROM books WHERE 1=1";
    const params = [];

    if (search) {
        sql += " AND (title LIKE ? OR author LIKE ?)";
        params.push(`%${search}%`, `%${search}%`);
    }
    if (genre && genre !== "all") {
        sql += " AND genre = ?";
        params.push(genre);
    }

    db.query(sql, params, (err, result) => {
        if (err) return res.json([]);
        res.json(result);
    });
});

// GET GENRES (for filter dropdown)
app.get("/genres", verifyToken, (req, res) => {
    db.query("SELECT DISTINCT genre FROM books WHERE genre IS NOT NULL AND genre != ''", (err, result) => {
        if (err) return res.json([]);
        res.json(result.map(r => r.genre));
    });
});

// ADD BOOK (LIBRARIAN ONLY)
app.post("/books", verifyToken, requireLibrarian, (req, res) => {
    const { title, author, genre, isbn, year, description, copies } = req.body;
    if (!title || !author) return res.json({ success: false, message: "Title and author required" });

    db.query(
        "INSERT INTO books (title, author, genre, isbn, year, description, copies) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [title, author, genre || "", isbn || "", year || null, description || "", copies || 1],
        (err) => {
            if (err) return res.json({ success: false, message: err.message });
            res.json({ success: true });
        }
    );
});

// DELETE BOOK (LIBRARIAN ONLY)
app.delete("/books/:id", verifyToken, requireLibrarian, (req, res) => {
    const id = req.params.id;
    // First check if any active borrows exist
    db.query("SELECT id FROM borrow_records WHERE book_id = ? AND returned_at IS NULL", [id], (err, rows) => {
        if (rows && rows.length > 0) return res.json({ success: false, message: "Book currently borrowed by a student" });
        db.query("DELETE FROM books WHERE id = ?", [id], () => res.json({ success: true }));
    });
});

// ─────────────────────────────────────────
// BORROW REQUEST ROUTES
// ─────────────────────────────────────────

// STUDENT: Submit a borrow request
app.post("/borrow-request/:bookId", verifyToken, (req, res) => {
    if (req.user.role === "librarian") return res.json({ success: false, message: "Librarians cannot borrow books" });
    const bookId = req.params.bookId;
    const userId = req.user.id;

    // Check if student already has this book (active borrow)
    db.query(
        "SELECT id FROM borrow_records WHERE user_id = ? AND book_id = ? AND returned_at IS NULL",
        [userId, bookId],
        (err, rows) => {
            if (rows && rows.length > 0) return res.json({ success: false, message: "You already have this book borrowed" });

            // Check if student already has a pending request for this book
            db.query(
                "SELECT id FROM borrow_requests WHERE user_id = ? AND book_id = ? AND status = 'pending'",
                [userId, bookId],
                (err2, rows2) => {
                    if (rows2 && rows2.length > 0) return res.json({ success: false, message: "You already have a pending request for this book" });

                    // Check if book has copies available
                    db.query("SELECT copies FROM books WHERE id = ?", [bookId], (err3, bookRows) => {
                        if (!bookRows || bookRows.length === 0) return res.json({ success: false, message: "Book not found" });
                        if (bookRows[0].copies <= 0) return res.json({ success: false, message: "No copies available to request" });

                        // Insert borrow request
                        db.query(
                            "INSERT INTO borrow_requests (user_id, book_id) VALUES (?, ?)",
                            [userId, bookId],
                            (err4) => {
                                if (err4) return res.json({ success: false, message: "Could not create request" });
                                res.json({ success: true, message: "Borrow request sent to librarian!" });
                            }
                        );
                    });
                }
            );
        }
    );
});

// LIBRARIAN: Get all pending borrow requests
app.get("/borrow-requests", verifyToken, requireLibrarian, (req, res) => {
    const sql = `
    SELECT br.id, br.requested_at, br.status,
           u.name AS student, u.email, u.branch, u.semester,
           b.id AS book_id, b.title, b.author, b.genre, b.copies
    FROM borrow_requests br
    JOIN users u ON br.user_id = u.id
    JOIN books b ON br.book_id = b.id
    WHERE br.status = 'pending'
    ORDER BY br.requested_at ASC
  `;
    db.query(sql, (err, result) => {
        if (err) return res.json([]);
        res.json(result);
    });
});

// LIBRARIAN: Approve a borrow request
app.put("/borrow-request/:id/approve", verifyToken, requireLibrarian, (req, res) => {
    const requestId = req.params.id;

    // Get the request details
    db.query(
        "SELECT * FROM borrow_requests WHERE id = ? AND status = 'pending'",
        [requestId],
        (err, rows) => {
            if (!rows || rows.length === 0) return res.json({ success: false, message: "Request not found or already handled" });

            const request = rows[0];
            const { user_id, book_id } = request;

            // Reduce copies
            db.query("UPDATE books SET copies = copies - 1 WHERE id = ? AND copies > 0", [book_id], (err2, result) => {
                if (!result || result.affectedRows === 0) {
                    // No copies left, reject it
                    db.query(
                        "UPDATE borrow_requests SET status = 'rejected', responded_at = ? WHERE id = ?",
                        [new Date(), requestId],
                        () => res.json({ success: false, message: "No copies available — request was auto-rejected" })
                    );
                    return;
                }

                // Calculate due date (14 days from now)
                const dueDate = new Date();
                dueDate.setDate(dueDate.getDate() + 14);

                // Create borrow record
                db.query(
                    "INSERT INTO borrow_records (user_id, book_id, due_date) VALUES (?, ?, ?)",
                    [user_id, book_id, dueDate],
                    (err3) => {
                        if (err3) {
                            // Rollback copy reduction
                            db.query("UPDATE books SET copies = copies + 1 WHERE id = ?", [book_id], () => { });
                            return res.json({ success: false, message: "Failed to create borrow record" });
                        }

                        // Mark request as approved
                        db.query(
                            "UPDATE borrow_requests SET status = 'approved', responded_at = ? WHERE id = ?",
                            [new Date(), requestId],
                            (err4) => {
                                if (err4) return res.json({ success: false, message: "Borrow created but status update failed" });
                                res.json({ success: true, message: "Request approved! Book is now borrowed.", dueDate });
                            }
                        );
                    }
                );
            });
        }
    );
});

// LIBRARIAN: Reject a borrow request
app.put("/borrow-request/:id/reject", verifyToken, requireLibrarian, (req, res) => {
    const requestId = req.params.id;
    db.query(
        "UPDATE borrow_requests SET status = 'rejected', responded_at = ? WHERE id = ? AND status = 'pending'",
        [new Date(), requestId],
        (err, result) => {
            if (!result || result.affectedRows === 0) return res.json({ success: false, message: "Request not found or already handled" });
            res.json({ success: true, message: "Request rejected." });
        }
    );
});

// STUDENT: View my borrow requests
app.get("/my-borrow-requests", verifyToken, (req, res) => {
    const userId = req.user.id;
    const sql = `
    SELECT br.id, br.status, br.requested_at, br.responded_at,
           b.title, b.author, b.genre
    FROM borrow_requests br
    JOIN books b ON br.book_id = b.id
    WHERE br.user_id = ?
    ORDER BY br.requested_at DESC
  `;
    db.query(sql, [userId], (err, result) => {
        if (err) return res.json([]);
        res.json(result);
    });
});

// ─────────────────────────────────────────
// BORROW / RETURN ROUTES
// ─────────────────────────────────────────

// RETURN A BOOK
app.put("/return/:borrowId", verifyToken, (req, res) => {
    const borrowId = req.params.borrowId;
    const userId = req.user.id;

    db.query(
        "SELECT * FROM borrow_records WHERE id = ? AND user_id = ? AND returned_at IS NULL",
        [borrowId, userId],
        (err, rows) => {
            if (!rows || rows.length === 0) return res.json({ success: false, message: "Borrow record not found" });

            const record = rows[0];
            const now = new Date();
            const due = new Date(record.due_date);
            let fine = 0;

            if (now > due) {
                const daysLate = Math.ceil((now - due) / (1000 * 60 * 60 * 24));
                fine = daysLate * 5; // ₹5 per day
            }

            db.query(
                "UPDATE borrow_records SET returned_at = ?, fine_amount = ? WHERE id = ?",
                [now, fine, borrowId],
                (err2) => {
                    if (err2) return res.json({ success: false, message: "Return failed" });
                    // Restore copies
                    db.query("UPDATE books SET copies = copies + 1 WHERE id = ?", [record.book_id], () => {
                        res.json({ success: true, fine, message: fine > 0 ? `Returned with fine of ₹${fine}` : "Returned successfully!" });
                    });
                }
            );
        }
    );
});

// MY BORROW HISTORY (STUDENT)
app.get("/my-borrows", verifyToken, (req, res) => {
    const userId = req.user.id;
    const sql = `
    SELECT br.id, b.title, b.author, b.genre, br.borrowed_at, br.due_date, br.returned_at, br.fine_amount, br.fine_paid
    FROM borrow_records br
    JOIN books b ON br.book_id = b.id
    WHERE br.user_id = ?
    ORDER BY br.borrowed_at DESC
  `;
    db.query(sql, [userId], (err, result) => {
        if (err) return res.json([]);
        res.json(result);
    });
});

// ALL ACTIVE BORROWS (LIBRARIAN) — returns all data for grouping on client side
app.get("/all-borrows", verifyToken, requireLibrarian, (req, res) => {
    const sql = `
    SELECT br.id, u.id AS user_id, u.name AS student, u.email, u.branch, u.semester,
           b.title, b.author, b.genre, br.borrowed_at, br.due_date, br.returned_at, br.fine_amount, br.fine_paid
    FROM borrow_records br
    JOIN users u ON br.user_id = u.id
    JOIN books b ON br.book_id = b.id
    WHERE br.returned_at IS NULL
    ORDER BY u.name ASC, br.due_date ASC
  `;
    db.query(sql, (err, result) => {
        if (err) return res.json([]);
        res.json(result);
    });
});

// PAY FINE (LIBRARIAN ONLY)
app.put("/pay-fine/:borrowId", verifyToken, requireLibrarian, (req, res) => {
    const borrowId = req.params.borrowId;
    db.query(
        "SELECT * FROM borrow_records WHERE id = ? AND returned_at IS NOT NULL AND fine_amount > 0 AND fine_paid = FALSE",
        [borrowId],
        (err, rows) => {
            if (!rows || rows.length === 0)
                return res.json({ success: false, message: "No unpaid fine found for this record" });

            db.query(
                "UPDATE borrow_records SET fine_paid = TRUE WHERE id = ?",
                [borrowId],
                (err2) => {
                    if (err2) return res.json({ success: false, message: "Failed to mark fine as paid" });
                    res.json({ success: true, message: `Fine of ₹${rows[0].fine_amount} marked as paid.` });
                }
            );
        }
    );
});

// DASHBOARD STATS
app.get("/stats", verifyToken, (req, res) => {
    const userId = req.user.id;

    const queries = {
        totalBooks: "SELECT COUNT(*) AS count FROM books",
        totalCopies: "SELECT SUM(copies) AS count FROM books",
        activeborrows: "SELECT COUNT(*) AS count FROM borrow_records WHERE returned_at IS NULL",
        myActiveBorrows: `SELECT COUNT(*) AS count FROM borrow_records WHERE user_id = ? AND returned_at IS NULL`,
        myFine: `SELECT COALESCE(SUM(fine_amount),0) AS total FROM borrow_records WHERE user_id = ? AND returned_at IS NOT NULL AND fine_amount > 0`,
        pendingRequests: "SELECT COUNT(*) AS count FROM borrow_requests WHERE status = 'pending'",
    };

    Promise.all([
        new Promise(r => db.query(queries.totalBooks, (e, d) => r(d ? d[0].count : 0))),
        new Promise(r => db.query(queries.totalCopies, (e, d) => r(d ? d[0].count || 0 : 0))),
        new Promise(r => db.query(queries.activeborrows, (e, d) => r(d ? d[0].count : 0))),
        new Promise(r => db.query(queries.myActiveBorrows, [userId], (e, d) => r(d ? d[0].count : 0))),
        new Promise(r => db.query(queries.myFine, [userId], (e, d) => r(d ? d[0].total : 0))),
        new Promise(r => db.query(queries.pendingRequests, (e, d) => r(d ? d[0].count : 0))),
    ]).then(([totalBooks, totalCopies, activeBorrows, myBorrows, myFine, pendingRequests]) => {
        res.json({ totalBooks, totalCopies, activeBorrows, myBorrows, myFine, pendingRequests });
    });
});

// ─────────────────────────────────────────
// REVIEW ROUTES (MONGODB)
// ─────────────────────────────────────────

app.post("/reviews", verifyToken, async (req, res) => {
    if (!Review) return res.json({ success: false, message: "Review system unavailable" });
    const { bookId, bookTitle, rating, review } = req.body;
    if (!review || !bookId) return res.json({ success: false, message: "Review and bookId required" });

    // Check if user already reviewed this book
    const existing = await Review.findOne({ bookId, userId: req.user.id });
    if (existing) {
        await Review.findByIdAndUpdate(existing._id, { rating, review, createdAt: new Date() });
        return res.json({ success: true, message: "Review updated" });
    }

    const r = new Review({ bookId, bookTitle, user: req.user.name, userId: req.user.id, rating: rating || 5, review });
    await r.save();
    res.json({ success: true });
});

app.get("/reviews/:bookId", verifyToken, async (req, res) => {
    if (!Review) return res.json([]);
    const data = await Review.find({ bookId: req.params.bookId }).sort({ createdAt: -1 });
    res.json(data);
});

// ─────────────────────────────────────────
// NOTICE BOARD ROUTES (MONGODB)
// ─────────────────────────────────────────

app.post("/notices", verifyToken, requireLibrarian, async (req, res) => {
    if (!Notice) return res.json({ success: false });
    const { title, message } = req.body;
    const n = new Notice({ title, message, postedBy: req.user.name });
    await n.save();
    res.json({ success: true });
});

app.get("/notices", verifyToken, async (req, res) => {
    if (!Notice) return res.json([]);
    const data = await Notice.find().sort({ createdAt: -1 }).limit(10);
    res.json(data);
});

app.delete("/notices/:id", verifyToken, requireLibrarian, async (req, res) => {
    if (!Notice) return res.json({ success: false });
    await Notice.findByIdAndDelete(req.params.id);
    res.json({ success: true });
});

// ─────────────────────────────────────────
app.listen(3000, () => console.log("🚀 Server running on http://localhost:3000"));
