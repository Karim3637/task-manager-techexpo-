require('dotenv').config();

const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");

const app = express();
app.use(express.json());
app.use(cors());
app.use((req, res, next) => {
  console.log("📥 Request received:", req.method, req.url);
  next();
});

const JWT_SECRET = process.env.JWT_SECRET;

// ✅ Debugging MongoDB Connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ Connected to MongoDB Atlas"))
  .catch((err) => {
    console.error("❌ MongoDB connection error:", err.message);
  });

// User model
const UserSchema = new mongoose.Schema({
  username: String,
  password: String,
});
const User = mongoose.model("User", UserSchema);

// Task model
const TaskSchema = new mongoose.Schema({
  title: String,
  description: String,
  done: { type: Boolean, default: false },
  userId: mongoose.Schema.Types.ObjectId,
});
const Task = mongoose.model("Task", TaskSchema);

// Middleware to check token
function auth(req, res, next) {
  const token = req.headers["authorization"];
  if (!token) {
    console.warn("⚠️ No token provided");
    return res.sendStatus(401);
  }
  try {
    const decoded = jwt.verify(token.split(" ")[1], JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    console.error("❌ Token verification failed:", err.message);
    res.sendStatus(401);
  }
}

// Register
app.post("/register", async (req, res) => {
  try {
    console.log("📩 Register request:", req.body);
    const { username, password } = req.body;
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ username, password: hashed });
    res.json(user);
  } catch (err) {
    console.error("❌ Error in /register:", err.message);
    res.status(500).json({ error: "Register failed" });
  }
});

// Login
app.post("/login", async (req, res) => {
  try {
    console.log("📩 Login request:", req.body);
    const { username, password } = req.body;
    const user = await User.findOne({ username });
    if (!user) {
      console.warn("⚠️ User not found:", username);
      return res.sendStatus(401);
    }
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      console.warn("⚠️ Wrong password for user:", username);
      return res.sendStatus(401);
    }
    const token = jwt.sign({ id: user._id }, JWT_SECRET);
    res.json({ token });
  } catch (err) {
    console.error("❌ Error in /login:", err.message);
    res.status(500).json({ error: "Login failed" });
  }
});

// Get tasks
app.get("/tasks", auth, async (req, res) => {
  try {
    console.log("📩 Fetching tasks for user:", req.user.id);
    const tasks = await Task.find({ userId: req.user.id });
    res.json(tasks);
  } catch (err) {
    console.error("❌ Error in /tasks:", err.message);
    res.status(500).json({ error: "Failed to get tasks" });
  }
});

// Add task
app.post("/tasks", auth, async (req, res) => {
  try {
    console.log("📩 Add task request:", req.body, "by user:", req.user.id);
    const task = await Task.create({
      title: req.body.title,
      description: req.body.description,
      userId: req.user.id,
    });
    res.json(task);
  } catch (err) {
    console.error("❌ Error in /tasks POST:", err.message);
    res.status(500).json({ error: "Failed to add task" });
  }
});

// Mark done
app.put("/tasks/:id", auth, async (req, res) => {
  try {
    console.log("📩 Mark task done:", req.params.id, "by user:", req.user.id);
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { done: true },
      { new: true }
    );
    res.json(task);
  } catch (err) {
    console.error("❌ Error in /tasks PUT:", err.message);
    res.status(500).json({ error: "Failed to update task" });
  }
});

app.get("/", (req, res) => {
  res.send("✅ Server is working!");
});

app.listen(5000, () => console.log("🚀 Server running on http://localhost:5000"));
