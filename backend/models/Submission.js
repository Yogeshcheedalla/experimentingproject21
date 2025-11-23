/* eslint-env node */
/* global require, module */
const mongoose = require("mongoose");

const submissionSchema = new mongoose.Schema({
  assignment: { type: mongoose.Schema.Types.ObjectId, ref: "Assignment", required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  fileUrl: { type: String, required: true },
  grade: { type: String },
  feedback: { type: String }
}, { timestamps: true });

module.exports = mongoose.models.Submission || mongoose.model("Submission", submissionSchema);
