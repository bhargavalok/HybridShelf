const mysql = require("mysql2");

const db = mysql.createConnection({
  host: "localhost",
  user: "root",
  password: "alokbhargav",
  database: "library_db"
});

db.connect(err => {
  if (err) console.log("❌ MySQL Error:", err.message);
  else console.log("✅ MySQL Connected");
});

module.exports = db;
