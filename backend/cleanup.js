// cleanup.js — clears all test data, keeps books
const mongoose = require("mongoose");
const db = require("./db_mysql");

async function cleanup() {
    // 1. Clear MongoDB notices and reviews
    await mongoose.connect("mongodb://127.0.0.1:27017/library_reviews");
    await mongoose.connection.collection("notices").deleteMany({});
    await mongoose.connection.collection("reviews").deleteMany({});
    console.log("✅ MongoDB: notices and reviews cleared");

    // 2. Clear MySQL borrow records and test users (keep books)
    await new Promise(r => db.query("DELETE FROM borrow_records", r));
    console.log("✅ MySQL: borrow_records cleared");

    await new Promise(r => db.query("DELETE FROM users", r));
    console.log("✅ MySQL: all test users cleared");

    // 3. Reset book copies back to original values
    await new Promise(r => db.query(`
    UPDATE books SET copies = CASE
      WHEN title = 'The Pragmatic Programmer'   THEN 3
      WHEN title = 'Introduction to Algorithms' THEN 2
      WHEN title = 'Sapiens'                    THEN 4
      WHEN title = 'Clean Code'                 THEN 2
      WHEN title = 'The Great Gatsby'           THEN 5
      WHEN title = 'Atomic Habits'              THEN 3
      WHEN title = 'Operating Systems'          THEN 5
      ELSE copies
    END
  `, r));
    console.log("✅ MySQL: book copy counts reset");

    console.log("\n🎉 Database is clean and ready for demo!");
    process.exit(0);
}

cleanup().catch(e => { console.error(e); process.exit(1); });
