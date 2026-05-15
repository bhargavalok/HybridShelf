const jwt = require("jsonwebtoken");
const SECRET = "library_secret_key_2024";

function verifyToken(req, res, next) {
    const authHeader = req.headers["authorization"];
    if (!authHeader) return res.status(401).json({ success: false, message: "No token provided" });

    const token = authHeader.split(" ")[1];
    if (!token) return res.status(401).json({ success: false, message: "Malformed token" });

    try {
        const decoded = jwt.verify(token, SECRET);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(403).json({ success: false, message: "Invalid or expired token" });
    }
}

function requireLibrarian(req, res, next) {
    if (req.user.role !== "librarian") {
        return res.status(403).json({ success: false, message: "Librarians only" });
    }
    next();
}

module.exports = { verifyToken, requireLibrarian, SECRET };
