/* eslint-env node */
/* global require, module */
const mongoose = require("mongoose");

const assignmentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  course: String,
  description: String,
  status: { type: String, default: "Active" },
  deadline: { type: String, required: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
}, { timestamps: true });

module.exports = mongoose.models.Assignment || mongoose.model("Assignment", assignmentSchema);
