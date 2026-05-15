// ═══════════════════════════════════════
//  LIBRARYHUB — FRONTEND SCRIPT
// ═══════════════════════════════════════

const API = "http://localhost:3000";
let currentUser = null;
let currentToken = null;
let selectedStars = 5;
let searchTimer = null;
let currentBookForModal = null;

// ─────────────────────────────────────────
//  TOAST SYSTEM
// ─────────────────────────────────────────
function toast(msg, type = "info") {
    const icons = { success: "✅", error: "❌", info: "ℹ️", warning: "⚠️" };
    const container = document.getElementById("toastContainer");
    const el = document.createElement("div");
    el.className = `toast is-${type}`;
    el.innerHTML = `<span class="toast-icon">${icons[type]}</span><span>${msg}</span>`;
    container.appendChild(el);
    setTimeout(() => {
        el.classList.add("toast-fade");
        el.addEventListener("animationend", () => el.remove());
    }, 3500);
}

// ─────────────────────────────────────────
//  API HELPER
// ─────────────────────────────────────────
async function api(path, options = {}) {
    const headers = { "Content-Type": "application/json" };
    if (currentToken) headers["Authorization"] = `Bearer ${currentToken}`;
    const res = await fetch(API + path, { headers, ...options });
    return res.json();
}

// ─────────────────────────────────────────
//  AUTH PAGE TOGGLING
// ─────────────────────────────────────────
function showTab(tab) {
    const isLogin = tab === "login";
    document.getElementById("loginForm").style.display = isLogin ? "flex" : "none";
    document.getElementById("registerForm").style.display = isLogin ? "none" : "flex";
    document.getElementById("tabLogin").classList.toggle("active", isLogin);
    document.getElementById("tabRegister").classList.toggle("active", !isLogin);
}

function togglePass(inputId, btn) {
    const input = document.getElementById(inputId);
    input.type = input.type === "password" ? "text" : "password";
    btn.textContent = input.type === "password" ? "👁" : "🙈";
}

function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// ─────────────────────────────────────────
//  REGISTER
// ─────────────────────────────────────────
function toggleStudentFields(role) {
    const fields = document.getElementById("studentFields");
    if (fields) fields.style.display = role === "librarian" ? "none" : "block";
}

async function register(e) {
    e.preventDefault();
    const name = document.getElementById("rname").value.trim();
    const email = document.getElementById("remail").value.trim();
    const password = document.getElementById("rpass").value;
    const role = document.getElementById("rrole").value;
    const branch = role === "student" ? (document.getElementById("rbranch")?.value.trim() || "") : "";
    const semester = role === "student" ? (document.getElementById("rsemester")?.value || null) : null;

    if (!name) return toast("Please enter your name", "warning");
    if (!isValidEmail(email)) return toast("Please enter a valid email address", "warning");
    if (password.length < 6) return toast("Password must be at least 6 characters", "warning");

    setLoading("registerBtn", true);
    try {
        const data = await api("/register", {
            method: "POST",
            body: JSON.stringify({ name, email, password, role, branch, semester })
        });
        if (data.success) {
            toast("Account created! Please sign in.", "success");
            document.getElementById("registerForm").reset();
            toggleStudentFields("student"); // reset fields visibility
            showTab("login");
        } else {
            toast(data.message || "Registration failed", "error");
        }
    } catch {
        toast("Cannot connect to server. Is the backend running?", "error");
    } finally {
        setLoading("registerBtn", false);
    }
}

// ─────────────────────────────────────────
//  LOGIN
// ─────────────────────────────────────────
async function login(e) {
    e.preventDefault();
    const email = document.getElementById("lemail").value.trim();
    const password = document.getElementById("lpass").value;

    if (!isValidEmail(email)) return toast("Please enter a valid email address", "warning");
    if (!password) return toast("Please enter your password", "warning");

    setLoading("loginBtn", true);
    try {
        const data = await api("/login", {
            method: "POST",
            body: JSON.stringify({ email, password })
        });
        if (data.success) {
            currentUser = data.user;
            currentToken = data.token;
            localStorage.setItem("lmsToken", currentToken);
            localStorage.setItem("lmsUser", JSON.stringify(currentUser));
            initApp();
        } else {
            toast(data.message || "Invalid credentials", "error");
        }
    } catch {
        toast("Cannot connect to server. Is the backend running?", "error");
    } finally {
        setLoading("loginBtn", false);
    }
}

function setLoading(btnId, loading) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.querySelector(".btn-text").style.display = loading ? "none" : "inline";
    btn.querySelector(".btn-loader").style.display = loading ? "inline-block" : "none";
    btn.disabled = loading;
}

// ─────────────────────────────────────────
//  LOGOUT
// ─────────────────────────────────────────
function logout() {
    currentUser = null;
    currentToken = null;
    localStorage.removeItem("lmsToken");
    localStorage.removeItem("lmsUser");
    document.getElementById("mainApp").style.display = "none";
    document.getElementById("authPage").style.display = "flex";
    document.getElementById("loginForm").reset();
    showTab("login");
    toast("Signed out successfully", "info");
}

// ─────────────────────────────────────────
//  INIT APP AFTER LOGIN
// ─────────────────────────────────────────
function initApp() {
    document.getElementById("authPage").style.display = "none";
    document.getElementById("mainApp").style.display = "block";

    // Set up navbar
    const initials = currentUser.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
    document.getElementById("navAvatar").textContent = initials;
    document.getElementById("navUserName").textContent = currentUser.name;
    document.getElementById("navUserRole").textContent = currentUser.role;
    document.getElementById("dashWelcome").textContent = `Welcome back, ${currentUser.name.split(" ")[0]}! 👋`;

    // Show/hide nav items based on role
    if (currentUser.role === "librarian") {
        document.getElementById("navManage").style.display = "inline-flex";
        document.getElementById("navMyBooks").style.display = "none";
    } else {
        // Students: hide Manage tab entirely, show My Books
        document.getElementById("navManage").style.display = "none";
        document.getElementById("navMyBooks").style.display = "inline-flex";
    }

    navigateTo("dashboard");
}

// ─────────────────────────────────────────
//  NAVIGATION
// ─────────────────────────────────────────
function navigateTo(page, e) {
    if (e) e.preventDefault();
    // Block students from accessing the librarian manage page
    if (page === "manage" && currentUser?.role !== "librarian") {
        toast("Access denied. Librarians only.", "error");
        return;
    }
    const pages = ["dashboard", "catalog", "mybooks", "notices", "manage"];
    pages.forEach(p => {
        const el = document.getElementById("page" + p.charAt(0).toUpperCase() + p.slice(1));
        if (el) el.style.display = p === page ? "block" : "none";
    });
    // Update active nav link
    document.querySelectorAll(".nav-link").forEach(l => l.classList.remove("active"));
    const activeNavId = "nav" + page.charAt(0).toUpperCase() + page.slice(1);
    const navEl = document.getElementById(activeNavId);
    if (navEl) navEl.classList.add("active");

    // Load data for each page
    if (page === "dashboard") loadDashboard();
    if (page === "catalog") { loadBooks(); loadGenres(); }
    if (page === "mybooks") loadMyBorrows();
    if (page === "notices") loadNotices();
    if (page === "manage") { loadBorrowRequests(); loadAllBorrows(); loadStudents(); }
}

// ─────────────────────────────────────────
//  DASHBOARD
// ─────────────────────────────────────────
async function loadDashboard() {
    try {
        const stats = await api("/stats");
        document.getElementById("statTotalBooks").textContent = stats.totalBooks || 0;
        document.getElementById("statAvailable").textContent = stats.totalCopies || 0;

        if (currentUser.role === "librarian") {
            document.getElementById("statBorrowed").textContent = stats.activeBorrows || 0;
            document.getElementById("statBorrowedLabel").textContent = "Books Borrowed";
            document.getElementById("statFineCard").style.display = "none";
        } else {
            document.getElementById("statBorrowed").textContent = stats.myBorrows || 0;
            document.getElementById("statBorrowedLabel").textContent = "My Active Borrows";
            document.getElementById("statFine").textContent = `₹${stats.myFine || 0}`;
        }
    } catch { /* Stats not critical */ }

    // Load recent notices preview
    try {
        const notices = await api("/notices");
        const el = document.getElementById("dashNotices");
        if (!notices.length) { el.innerHTML = '<p class="empty-msg">No notices yet.</p>'; return; }
        el.innerHTML = notices.slice(0, 3).map(n => `
      <div class="dash-notice-item">
        <h4>${escHtml(n.title)}</h4>
        <p>${escHtml(n.message).slice(0, 80)}${n.message.length > 80 ? "…" : ""}</p>
      </div>
    `).join("");
    } catch { }

    // Load recent activity
    try {
        if (currentUser.role === "student") {
            const borrows = await api("/my-borrows");
            const el = document.getElementById("dashActivity");
            if (!borrows.length) { el.innerHTML = '<p class="empty-msg">No activity yet. Go borrow a book!</p>'; return; }
            el.innerHTML = borrows.slice(0, 4).map(b => {
                const isOverdue = !b.returned_at && new Date(b.due_date) < new Date();
                const isReturned = !!b.returned_at;
                const dotClass = isReturned ? "returned" : isOverdue ? "overdue" : "";
                const status = isReturned ? "Returned" : isOverdue ? "⚠ Overdue" : `Due ${fmtDate(b.due_date)}`;
                return `<div class="dash-activity-item">
          <div class="activity-dot ${dotClass}"></div>
          <div><div class="activity-book">${escHtml(b.title)}</div><div class="activity-meta">${status}</div></div>
        </div>`;
            }).join("");
        } else {
            document.getElementById("dashActivityTitle").textContent = "📋 Active Borrows";
            const borrows = await api("/all-borrows");
            const el = document.getElementById("dashActivity");
            if (!borrows.length) { el.innerHTML = '<p class="empty-msg">No active borrows.</p>'; return; }
            el.innerHTML = borrows.slice(0, 4).map(b => {
                const isOverdue = new Date(b.due_date) < new Date();
                return `<div class="dash-activity-item">
          <div class="activity-dot ${isOverdue ? "overdue" : ""}"></div>
          <div><div class="activity-book">${escHtml(b.title)}</div><div class="activity-meta">${escHtml(b.student)} — Due ${fmtDate(b.due_date)}</div></div>
        </div>`;
            }).join("");
        }
    } catch { }
}

// ─────────────────────────────────────────
//  BOOK CATALOG
// ─────────────────────────────────────────
async function loadGenres() {
    try {
        const genres = await api("/genres");
        const sel = document.getElementById("genreFilter");
        sel.innerHTML = '<option value="all">All Genres</option>';
        genres.forEach(g => {
            const opt = document.createElement("option");
            opt.value = g; opt.textContent = g;
            sel.appendChild(opt);
        });
    } catch { }
}

function debounceSearch() {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadBooks, 350);
}

async function loadBooks() {
    const search = document.getElementById("searchInput")?.value?.trim() || "";
    const genre = document.getElementById("genreFilter")?.value || "all";
    document.getElementById("booksGrid").innerHTML = '<p class="loading-msg">Loading books…</p>';

    try {
        const params = new URLSearchParams();
        if (search) params.set("search", search);
        if (genre !== "all") params.set("genre", genre);
        const books = await api("/books?" + params.toString());

        const grid = document.getElementById("booksGrid");
        if (!books.length) {
            grid.innerHTML = '<p class="empty-msg" style="grid-column:1/-1">No books found. Try a different search.</p>';
            return;
        }
        grid.innerHTML = books.map(b => buildBookCard(b)).join("");
    } catch {
        document.getElementById("booksGrid").innerHTML = '<p class="empty-msg" style="grid-column:1/-1">Failed to load books.</p>';
    }
}

function buildBookCard(b) {
    const genreClass = genreToClass(b.genre);
    const hasCopies = (b.copies || 0) > 0;
    return `
    <div class="book-card genre-${genreClass}" onclick="openBookModal(${b.id})" data-id="${b.id}">
      <div class="book-card-spine spine-${genreClass}"></div>
      <div class="book-card-body">
        <span class="book-genre-tag">${escHtml(b.genre || "General")}</span>
        <div class="book-title">${escHtml(b.title)}</div>
        <div class="book-author">by ${escHtml(b.author)}${b.year ? ` · ${b.year}` : ""}</div>
        <div class="book-meta">
          <span class="book-copies ${hasCopies ? "copies-available" : "copies-none"}">
            ${hasCopies ? `${b.copies} ${b.copies === 1 ? "copy" : "copies"} available` : "Unavailable"}
          </span>
          ${currentUser?.role === "librarian" ? `<button class="btn-danger" onclick="event.stopPropagation();deleteBook(${b.id})">Remove</button>` : ""}
        </div>
      </div>
    </div>`;
}

function genreToClass(genre) {
    if (!genre) return "default";
    const g = genre.toLowerCase().replace(/\s+/g, "-");
    const known = ["technology", "fiction", "history", "science", "self-help", "computer-science"];
    return known.includes(g) ? g : "default";
}

// ─────────────────────────────────────────
//  BOOK MODAL
// ─────────────────────────────────────────
async function openBookModal(bookId) {
    const modal = document.getElementById("bookModal");
    const content = document.getElementById("modalContent");
    currentBookForModal = bookId;
    modal.style.display = "flex";
    content.innerHTML = '<p class="loading-msg">Loading…</p>';

    try {
        // Get book details from the catalog — we have them in DOM, but let's do a proper fetch
        const books = await api("/books");
        const book = books.find(b => b.id === bookId);
        if (!book) { content.innerHTML = "<p>Book not found.</p>"; return; }

        const reviews = await api("/reviews/" + bookId);
        const avgRating = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : null;

        const isStudent = currentUser.role === "student";
        const hasCopies = (book.copies || 0) > 0;

        content.innerHTML = `
      <div class="modal-book-header">
        <div class="modal-book-title">${escHtml(book.title)}</div>
        <div class="modal-book-author">by ${escHtml(book.author)}</div>
        <div class="modal-tags">
          ${book.genre ? `<span class="modal-tag">${escHtml(book.genre)}</span>` : ""}
          ${book.year ? `<span class="modal-tag">${book.year}</span>` : ""}
          ${book.isbn ? `<span class="modal-tag">ISBN: ${escHtml(book.isbn)}</span>` : ""}
          ${avgRating ? `<span class="modal-tag">⭐ ${avgRating}</span>` : ""}
        </div>
      </div>
      ${book.description ? `<p class="modal-desc">${escHtml(book.description)}</p>` : ""}
      <div class="modal-actions">
        ${isStudent && hasCopies ? `<button class="btn-primary" onclick="requestBorrow(${book.id})">📬 Request to Borrow</button>` : ""}
        ${isStudent && !hasCopies ? `<button class="btn-primary" disabled style="opacity:0.5;cursor:not-allowed">Not Available</button>` : ""}
        ${currentUser.role === "librarian" ? `<button class="btn-danger" onclick="deleteBook(${book.id}); closeModalBtn();">🗑 Remove Book</button>` : ""}
        <span style="color:var(--text-secondary);font-size:0.85rem;align-self:center">
          ${book.copies} ${book.copies === 1 ? "copy" : "copies"} available
        </span>
      </div>
      <hr class="modal-divider"/>
      <div class="review-section">
        <h4>Reviews (${reviews.length})</h4>
        ${isStudent ? `
          <div class="form-group" style="margin-bottom:10px">
            <div class="star-rating" id="starRating">
              <span class="star active" onclick="setStars(1)">★</span>
              <span class="star active" onclick="setStars(2)">★</span>
              <span class="star active" onclick="setStars(3)">★</span>
              <span class="star active" onclick="setStars(4)">★</span>
              <span class="star active" onclick="setStars(5)">★</span>
            </div>
            <textarea id="reviewText" placeholder="Write your review…" rows="2" style="margin-top:8px"></textarea>
            <button class="btn-primary" style="margin-top:8px" onclick="submitReview(${book.id}, '${escHtml(book.title).replace(/'/g, "\\'")}')">Submit Review</button>
          </div>
        ` : ""}
        <div id="reviewsList">
          ${reviews.length ? reviews.map(r => `
            <div class="review-item">
              <div class="review-user">${escHtml(r.user)}</div>
              <div class="review-stars">${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}</div>
              <div class="review-text">${escHtml(r.review)}</div>
            </div>`).join("") : '<p class="empty-msg">No reviews yet. Be the first!</p>'}
        </div>
      </div>`;

        // Initialize star rating
        selectedStars = 5;
        setStars(5);
    } catch {
        content.innerHTML = '<p class="empty-msg">Failed to load book details.</p>';
    }
}

function setStars(n) {
    selectedStars = n;
    document.querySelectorAll(".star").forEach((s, i) => {
        s.classList.toggle("active", i < n);
    });
}

function closeModal(e) {
    if (e.target === document.getElementById("bookModal")) closeModalBtn();
}
function closeModalBtn() {
    document.getElementById("bookModal").style.display = "none";
    currentBookForModal = null;
}

// ─────────────────────────────────────────
//  BOOK ACTIONS
// ─────────────────────────────────────────
async function addBook(e) {
    e.preventDefault();
    const body = {
        title: document.getElementById("btitle").value.trim(),
        author: document.getElementById("bauthor").value.trim(),
        genre: document.getElementById("bgenre").value.trim(),
        isbn: document.getElementById("bisbn").value.trim(),
        year: document.getElementById("byear").value || null,
        copies: document.getElementById("bcopies").value || 1,
        description: document.getElementById("bdesc").value.trim(),
    };
    if (!body.title || !body.author) return toast("Title and author are required", "warning");

    const data = await api("/books", { method: "POST", body: JSON.stringify(body) });
    if (data.success) {
        toast("Book added successfully!", "success");
        document.getElementById("addBookForm").reset();
        loadAllBorrows();
    } else {
        toast(data.message || "Failed to add book", "error");
    }
}

async function deleteBook(id) {
    if (!confirm("Remove this book from the catalog?")) return;
    const data = await api("/books/" + id, { method: "DELETE" });
    if (data.success) {
        toast("Book removed", "success");
        loadBooks();
    } else {
        toast(data.message || "Could not remove book", "error");
    }
}

async function requestBorrow(bookId) {
    const data = await api("/borrow-request/" + bookId, { method: "POST" });
    if (data.success) {
        toast("📬 Request sent! Waiting for librarian approval.", "success");
        closeModalBtn();
        loadBooks();
    } else {
        toast(data.message || "Could not send request", "error");
    }
}

async function returnBook(borrowId) {
    const data = await api("/return/" + borrowId, { method: "PUT" });
    if (data.success) {
        if (data.fine > 0) {
            toast(`Returned! Fine due: ₹${data.fine} for being late.`, "warning");
        } else {
            toast("Book returned successfully!", "success");
        }
        loadMyBorrows();
        loadDashboard();
    } else {
        toast(data.message || "Return failed", "error");
    }
}

// ─────────────────────────────────────────
//  MY BORROWS
// ─────────────────────────────────────────
let allBorrowsData = [];
async function loadMyBorrows() {
    document.getElementById("activeBorrows").innerHTML = '<p class="loading-msg">Loading…</p>';
    document.getElementById("historyBorrows").innerHTML = '<p class="loading-msg">Loading…</p>';

    try {
        const borrows = await api("/my-borrows");
        allBorrowsData = borrows;
        renderBorrowTab("active");
    } catch {
        toast("Failed to load borrows", "error");
    }
}

function switchBorrowTab(tab, e) {
    document.querySelectorAll(".tab-sec").forEach(t => t.classList.remove("active"));
    if (e) e.target.classList.add("active");
    document.getElementById("activeBorrows").style.display = tab === "active" ? "block" : "none";
    document.getElementById("myRequestsSection") && (document.getElementById("myRequestsSection").style.display = tab === "requests" ? "block" : "none");
    document.getElementById("historyBorrows").style.display = tab === "history" ? "block" : "none";
    if (tab === "requests") loadMyRequests();
    else renderBorrowTab(tab);
}

function renderBorrowTab(tab) {
    const now = new Date();
    const active = allBorrowsData.filter(b => !b.returned_at);
    const history = allBorrowsData.filter(b => !!b.returned_at);
    const list = tab === "active" ? active : history;
    const container = document.getElementById(tab === "active" ? "activeBorrows" : "historyBorrows");

    if (!list.length) {
        container.innerHTML = `<p class="empty-msg">${tab === "active" ? "You have no active borrows. Go browse the catalog!" : "No return history yet."}</p>`;
        return;
    }

    container.innerHTML = list.map(b => {
        const due = new Date(b.due_date);
        const isOverdue = !b.returned_at && due < now;
        const daysUntilDue = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
        let cardClass = b.returned_at ? "returned" : isOverdue ? "overdue" : "";

        let badge = "";
        if (b.returned_at) badge = '<span class="badge badge-returned">Returned</span>';
        else if (isOverdue) badge = '<span class="badge badge-overdue">⚠ Overdue</span>';
        else badge = '<span class="badge badge-active">Active</span>';

        if (b.fine_amount > 0) {
            if (b.fine_paid) {
                badge += ` <span class="badge badge-returned" title="Fine paid">✅ ₹${b.fine_amount} Fine Paid</span>`;
            } else {
                badge += ` <span class="badge badge-overdue" title="Fine pending">💰 ₹${b.fine_amount} Fine Pending</span>`;
            }
        }

        return `
      <div class="borrow-card ${cardClass}">
        <div class="borrow-spine"></div>
        <div class="borrow-info">
          <div class="borrow-title">${escHtml(b.title)}</div>
          <div class="borrow-author">by ${escHtml(b.author)} ${b.genre ? `· ${escHtml(b.genre)}` : ""}</div>
          <div class="borrow-dates">
            <div class="borrow-date-item">
              <span class="date-label">Borrowed</span>
              <span class="date-value">${fmtDate(b.borrowed_at)}</span>
            </div>
            <div class="borrow-date-item">
              <span class="date-label">Due</span>
              <span class="date-value ${isOverdue ? "overdue-text" : ""}">
                ${fmtDate(b.due_date)} ${!b.returned_at ? (isOverdue ? `(${Math.abs(daysUntilDue)} days late)` : `(${daysUntilDue}d left)`) : ""}
              </span>
            </div>
            ${b.returned_at ? `<div class="borrow-date-item"><span class="date-label">Returned</span><span class="date-value">${fmtDate(b.returned_at)}</span></div>` : ""}
          </div>
        </div>
        <div class="borrow-badges">
          ${badge}
          ${!b.returned_at ? `<button class="btn-success" onclick="returnBook(${b.id})">Return</button>` : ""}
        </div>
      </div>`;
    }).join("");
}

// ─────────────────────────────────────────
//  LIBRARIAN: ALL BORROWS (Grouped by Student)
// ─────────────────────────────────────────
async function loadAllBorrows() {
    const wrap = document.getElementById("allBorrowsTable");
    if (!wrap) return;
    wrap.innerHTML = '<p class="loading-msg">Loading active borrows…</p>';

    try {
        const borrows = await api("/all-borrows");
        if (!borrows.length) {
            wrap.innerHTML = '<p class="empty-msg">No active borrows at the moment.</p>';
            return;
        }
        const now = new Date();

        // Group borrows by student (user_id)
        const grouped = {};
        borrows.forEach(b => {
            if (!grouped[b.user_id]) {
                grouped[b.user_id] = {
                    student: b.student,
                    email: b.email,
                    branch: b.branch || "—",
                    semester: b.semester ? `Sem ${b.semester}` : "—",
                    books: []
                };
            }
            grouped[b.user_id].books.push(b);
        });

        wrap.innerHTML = Object.values(grouped).map(group => {
            const booksHtml = group.books.map(b => {
                const isOverdue = new Date(b.due_date) < now;
                const badge = isOverdue
                    ? '<span class="badge badge-overdue">⚠ Overdue</span>'
                    : '<span class="badge badge-active">Active</span>';
                const fineBadge = b.fine_amount > 0
                    ? (b.fine_paid
                        ? `<span class="badge badge-returned" title="Fine collected">✅ ₹${b.fine_amount} Paid</span>`
                        : `<span class="badge badge-overdue" title="Fine not yet collected">💰 ₹${b.fine_amount} Unpaid</span>`)
                    : '';
                const payBtn = b.fine_amount > 0 && !b.fine_paid
                    ? `<button class="btn-success" style="padding:4px 10px;font-size:0.78rem" onclick="payFine(${b.id})">Mark Fine Paid</button>`
                    : '';
                return `<div class="grouped-book-row">
                    <div class="grouped-book-info">
                        <span class="grouped-book-title">${escHtml(b.title)}</span>
                        <span class="grouped-book-author">by ${escHtml(b.author)}</span>
                    </div>
                    <div class="grouped-book-dates">
                        <span>Borrowed: ${fmtDate(b.borrowed_at)}</span>
                        <span class="${isOverdue ? 'overdue-text' : ''}">Due: ${fmtDate(b.due_date)}</span>
                    </div>
                    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${badge}${fineBadge}${payBtn}</div>
                </div>`;
            }).join("");

            return `<div class="student-borrow-card">
                <div class="student-borrow-header">
                    <div class="student-borrow-avatar">${group.student.split(" ").map(n => n[0]).join("").toUpperCase().slice(0,2)}</div>
                    <div class="student-borrow-info">
                        <div class="student-borrow-name">${escHtml(group.student)}</div>
                        <div class="student-borrow-meta">${escHtml(group.email)} &nbsp;·&nbsp; ${escHtml(group.branch)} &nbsp;·&nbsp; ${escHtml(group.semester)}</div>
                    </div>
                    <div class="student-borrow-count">${group.books.length} book${group.books.length > 1 ? 's' : ''}</div>
                </div>
                <div class="grouped-books-list">${booksHtml}</div>
            </div>`;
        }).join("");
    } catch {
        wrap.innerHTML = '<p class="empty-msg">Failed to load borrows.</p>';
    }
}

// ─────────────────────────────────────────
//  LIBRARIAN: BORROW REQUESTS
// ─────────────────────────────────────────
async function loadBorrowRequests() {
    const wrap = document.getElementById("borrowRequestsWrap");
    if (!wrap) return;
    wrap.innerHTML = '<p class="loading-msg">Loading requests…</p>';

    try {
        const requests = await api("/borrow-requests");
        const badge = document.getElementById("pendingBadge");
        if (badge) {
            if (requests.length > 0) {
                badge.textContent = requests.length;
                badge.style.display = "inline-block";
            } else {
                badge.style.display = "none";
            }
        }
        if (!requests.length) {
            wrap.innerHTML = '<p class="empty-msg">No pending borrow requests.</p>';
            return;
        }
        wrap.innerHTML = requests.map(r => `
            <div class="borrow-request-card">
                <div class="br-student-info">
                    <div class="br-avatar">${r.student.split(" ").map(n=>n[0]).join("").toUpperCase().slice(0,2)}</div>
                    <div>
                        <div class="br-student-name">${escHtml(r.student)}</div>
                        <div class="br-student-meta">${escHtml(r.email)} · ${escHtml(r.branch||"—")} · ${r.semester ? "Sem " + r.semester : "—"}</div>
                    </div>
                </div>
                <div class="br-book-info">
                    <div class="br-book-title">📖 ${escHtml(r.title)}</div>
                    <div class="br-book-meta">by ${escHtml(r.author)} · ${escHtml(r.genre||"")} · ${r.copies} ${r.copies === 1 ? 'copy' : 'copies'} available</div>
                    <div class="br-requested-at">Requested: ${fmtDate(r.requested_at)}</div>
                </div>
                <div class="br-actions">
                    <button class="btn-success" onclick="approveRequest(${r.id})">✅ Approve</button>
                    <button class="btn-danger" onclick="rejectRequest(${r.id})">❌ Reject</button>
                </div>
            </div>`).join("");
    } catch {
        wrap.innerHTML = '<p class="empty-msg">Failed to load requests.</p>';
    }
}

async function approveRequest(requestId) {
    const data = await api("/borrow-request/" + requestId + "/approve", { method: "PUT" });
    if (data.success) {
        toast("✅ Request approved! Book is now borrowed.", "success");
        loadBorrowRequests();
        loadAllBorrows();
    } else {
        toast(data.message || "Could not approve request", "error");
        loadBorrowRequests();
    }
}

async function rejectRequest(requestId) {
    if (!confirm("Reject this borrow request?")) return;
    const data = await api("/borrow-request/" + requestId + "/reject", { method: "PUT" });
    if (data.success) {
        toast("Request rejected.", "info");
        loadBorrowRequests();
    } else {
        toast(data.message || "Could not reject request", "error");
    }
}

async function payFine(borrowId) {
    const data = await api("/pay-fine/" + borrowId, { method: "PUT" });
    if (data.success) {
        toast("💰 " + data.message, "success");
        loadAllBorrows();
    } else {
        toast(data.message || "Could not mark fine as paid", "error");
    }
}

// ─────────────────────────────────────────
//  STUDENT: MY BORROW REQUESTS
// ─────────────────────────────────────────
async function loadMyRequests() {
    const container = document.getElementById("myRequestsSection");
    if (!container) return;
    container.innerHTML = '<p class="loading-msg">Loading your requests…</p>';

    try {
        const requests = await api("/my-borrow-requests");
        if (!requests.length) {
            container.innerHTML = '<p class="empty-msg">You have not made any borrow requests yet.</p>';
            return;
        }
        container.innerHTML = requests.map(r => {
            const statusClass = r.status === "approved" ? "badge-active" : r.status === "rejected" ? "badge-overdue" : "badge-pending";
            const statusLabel = r.status === "approved" ? "✅ Approved" : r.status === "rejected" ? "❌ Rejected" : "⏳ Pending";
            return `<div class="borrow-card">
                <div class="borrow-spine"></div>
                <div class="borrow-info">
                    <div class="borrow-title">${escHtml(r.title)}</div>
                    <div class="borrow-author">by ${escHtml(r.author)} ${r.genre ? '· ' + escHtml(r.genre) : ''}</div>
                    <div class="borrow-dates">
                        <div class="borrow-date-item">
                            <span class="date-label">Requested</span>
                            <span class="date-value">${fmtDate(r.requested_at)}</span>
                        </div>
                        ${r.responded_at ? `<div class="borrow-date-item"><span class="date-label">Responded</span><span class="date-value">${fmtDate(r.responded_at)}</span></div>` : ''}
                    </div>
                </div>
                <div class="borrow-badges">
                    <span class="badge ${statusClass}">${statusLabel}</span>
                </div>
            </div>`;
        }).join("");
    } catch {
        container.innerHTML = '<p class="empty-msg">Failed to load requests.</p>';
    }
}

// ─────────────────────────────────────────
//  LIBRARIAN: REGISTERED STUDENTS
// ─────────────────────────────────────────
async function loadStudents() {
    const wrap = document.getElementById("studentsTable");
    if (!wrap) return;
    wrap.innerHTML = '<p class="loading-msg">Loading students…</p>';

    try {
        const students = await api("/students");
        if (!students.length) {
            wrap.innerHTML = '<p class="empty-msg">No students registered yet.</p>';
            return;
        }
        wrap.innerHTML = `<table>
            <thead>
                <tr>
                    <th>#</th>
                    <th>Student Name</th>
                    <th>Email</th>
                    <th>Branch</th>
                    <th>Semester</th>
                    <th>Registered On</th>
                </tr>
            </thead>
            <tbody>
                ${students.map((s, i) => `<tr>
                    <td>${i + 1}</td>
                    <td><strong>${escHtml(s.name)}</strong></td>
                    <td><small>${escHtml(s.email)}</small></td>
                    <td>${escHtml(s.branch || "—")}</td>
                    <td>${s.semester ? `Semester ${s.semester}` : "—"}</td>
                    <td>${fmtDate(s.created_at)}</td>
                </tr>`).join("")}
            </tbody>
        </table>`;
    } catch {
        wrap.innerHTML = '<p class="empty-msg">Failed to load students.</p>';
    }
}

// ─────────────────────────────────────────
//  NOTICES
// ─────────────────────────────────────────
async function loadNotices() {
    const container = document.getElementById("noticesListFull");
    if (!container) return;
    container.innerHTML = '<p class="loading-msg">Loading notices…</p>';

    try {
        const notices = await api("/notices");
        if (!notices.length) {
            container.innerHTML = '<p class="empty-msg">No notices posted yet.</p>';
            return;
        }
        container.innerHTML = notices.map(n => `
      <div class="notice-card">
        <div class="notice-title">${escHtml(n.title)}</div>
        <p class="notice-msg">${escHtml(n.message)}</p>
        <div class="notice-footer">
          <span class="notice-meta">
            Posted by <span class="notice-poster">${escHtml(n.postedBy)}</span>
            · ${fmtDate(n.createdAt)}
          </span>
          ${currentUser.role === "librarian"
                ? `<button class="btn-ghost" onclick="deleteNotice('${n._id}')">Delete</button>`
                : ""}
        </div>
      </div>`).join("");
    } catch {
        container.innerHTML = '<p class="empty-msg">Failed to load notices.</p>';
    }
}

async function postNotice(e) {
    e.preventDefault();
    const title = document.getElementById("ntitle").value.trim();
    const message = document.getElementById("nmsg").value.trim();
    if (!title || !message) return toast("Title and message are required", "warning");

    const data = await api("/notices", { method: "POST", body: JSON.stringify({ title, message }) });
    if (data.success) {
        toast("Notice posted!", "success");
        document.getElementById("noticeForm").reset();
        loadNotices();
    } else {
        toast("Could not post notice", "error");
    }
}

async function deleteNotice(id) {
    const data = await api("/notices/" + id, { method: "DELETE" });
    if (data.success) { toast("Notice removed", "info"); loadNotices(); }
}

// ─────────────────────────────────────────
//  REVIEWS
// ─────────────────────────────────────────
async function submitReview(bookId, bookTitle) {
    const text = document.getElementById("reviewText")?.value?.trim();
    if (!text) return toast("Please write a review", "warning");

    const data = await api("/reviews", {
        method: "POST",
        body: JSON.stringify({ bookId, bookTitle, rating: selectedStars, review: text })
    });
    if (data.success) {
        toast("Review submitted!", "success");
        openBookModal(bookId); // Refresh modal
    } else {
        toast(data.message || "Could not submit review", "error");
    }
}

// ─────────────────────────────────────────
//  UTILITIES
// ─────────────────────────────────────────
function fmtDate(dateStr) {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function escHtml(str) {
    if (str == null) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

// ─────────────────────────────────────────
//  AUTO-LOGIN FROM LOCALSTORAGE
// ─────────────────────────────────────────
(function checkSession() {
    const savedToken = localStorage.getItem("lmsToken");
    const savedUser = localStorage.getItem("lmsUser");
    if (savedToken && savedUser) {
        try {
            currentToken = savedToken;
            currentUser = JSON.parse(savedUser);
            // Quick token validity check
            const payload = JSON.parse(atob(savedToken.split(".")[1]));
            if (payload.exp * 1000 < Date.now()) { logout(); return; }
            initApp();
        } catch {
            logout();
        }
    }
})();
