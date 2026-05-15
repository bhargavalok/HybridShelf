const mongoose = require("mongoose");

mongoose.connect("mongodb://127.0.0.1:27017/library_reviews")
    .then(() => console.log("✅ MongoDB Connected"))
    .catch((e) => console.log("⚠️ MongoDB not connected:", e.message));

// Review Schema
const reviewSchema = new mongoose.Schema({
    bookId: Number,
    bookTitle: String,
    user: String,
    userId: Number,
    rating: { type: Number, min: 1, max: 5, default: 5 },
    review: String,
    createdAt: { type: Date, default: Date.now }
});

// Notice / Announcement Schema
const noticeSchema = new mongoose.Schema({
    title: String,
    message: String,
    postedBy: String,
    createdAt: { type: Date, default: Date.now }
});

const Review = mongoose.model("Review", reviewSchema);
const Notice = mongoose.model("Notice", noticeSchema);

module.exports = { Review, Notice };
