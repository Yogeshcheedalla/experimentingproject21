/* eslint-env node */
/* global require, module */
const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema({
  submission: { type: mongoose.Schema.Types.ObjectId, ref: "Submission" },
  student: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  text: String
}, { timestamps: true });

module.exports = mongoose.model("Comment", commentSchema);
