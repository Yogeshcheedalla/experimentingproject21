/* eslint-env node */
/* global require, process */
const express = require("express");
const mongoose = require("mongoose");
// use express.json() instead of body-parser (built-in)
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("./models/User");
const Assignment = require("./models/Assignment");
const Submission = require("./models/Submission");
const Comment = require("./models/Comment");

const app = express();

app.use(express.json());
app.use(cors());

// MongoDB connection
mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/assignmentApp", {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
  .then(() => console.log("✅ MongoDB Connected"))
  .catch((err) => {
    console.error("MongoDB connection error:", err);
    // don't exit automatically; surface the error for debugging
  });

// JWT secret (needed for login/signup only)
const JWT_SECRET = process.env.JWT_SECRET || "your_jwt_secret_key";

// ------------------ AUTH ------------------
app.post("/signup", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role)
      return res.status(400).json({ message: "All fields required" });

    const existingUser = await User.findOne({ email });
    if (existingUser)
      return res.status(400).json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ name, email, password: hashedPassword, role });
    await user.save();

    res.status(201).json({ message: "Signup successful" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ message: "All fields required" });

    const user = await User.findOne({ email });
    if (!user)
      return res.status(400).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(400).json({ message: "Invalid password" });

    const token = jwt.sign({ id: user._id, role: user.role }, JWT_SECRET, { expiresIn: "7d" });
    res.json({
      message: "Login successful",
      token,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role }
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ------------------ ASSIGNMENTS ------------------
// Create Assignment - No token required, uses userId from request body
app.post("/assignments", async (req, res) => {
  try {
    const { title, description, deadline, userId, role } = req.body;
    
    // Validate required fields
    if (!title || !description || !deadline) {
      return res.status(400).json({ message: "Title, description, and deadline are required" });
    }

    // Check if user is a teacher
    if (role !== "teacher") {
      return res.status(403).json({ message: "Only teachers can create assignments" });
    }

    const assignment = new Assignment({
      title,
      description,
      deadline,
      createdBy: userId // Store the teacher's ID
    });
    
    await assignment.save();
    res.status(201).json({ message: "Assignment created successfully", assignment });
  } catch (error) {
    console.error("Error creating assignment:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Get all assignments
app.get("/assignments", async (req, res) => {
  try {
    const assignments = await Assignment.find().populate("createdBy", "name email");
    res.json(assignments);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Get single assignment
app.get("/assignments/:id", async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id).populate("createdBy", "name email");
    if (!assignment) {
      return res.status(404).json({ message: "Assignment not found" });
    }
    res.json(assignment);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Delete assignment
app.delete("/assignments/:id", async (req, res) => {
  try {
    const assignment = await Assignment.findByIdAndDelete(req.params.id);
    if (!assignment) {
      return res.status(404).json({ message: "Assignment not found" });
    }
    res.json({ message: "Assignment deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ------------------ SUBMISSIONS ------------------
app.post("/submissions", async (req, res) => {
  try {
    const { assignmentId, fileUrl, studentId, role } = req.body;
    
    if (role !== "student") {
      return res.status(403).json({ message: "Only students can submit" });
    }

    if (!assignmentId || !fileUrl || !studentId) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const submission = new Submission({ 
      assignment: assignmentId, 
      student: studentId, 
      fileUrl 
    });
    
    await submission.save();
    res.status(201).json({ message: "Submission uploaded successfully", submission });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

app.get("/submissions/:assignmentId", async (req, res) => {
  try {
    const { assignmentId } = req.params;
    const submissions = await Submission.find({ assignment: assignmentId })
      .populate("student", "name email");
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// ------------------ COMMENTS ------------------
app.post("/comments", async (req, res) => {
  try {
    const { submissionId, text, studentId, role } = req.body;
    
    if (role !== "student") {
      return res.status(403).json({ message: "Only students can comment" });
    }

    if (!submissionId || !text || !studentId) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const comment = new Comment({ 
      submission: submissionId, 
      student: studentId, 
      text 
    });
    
    await comment.save();
    res.status(201).json({ message: "Comment added successfully", comment });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

app.get("/comments/:submissionId", async (req, res) => {
  try {
    const { submissionId } = req.params;
    const comments = await Comment.find({ submission: submissionId })
      .populate("student", "name email");
    res.json(comments);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Start server
app.listen(5000, () => console.log("🚀 Server running on http://localhost:5000"));