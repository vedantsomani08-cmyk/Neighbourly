"use strict";
// Optional: fills an EMPTY database with demo data (demo users all use the password "password123").
const path = require("path");
process.env.DATA_DIR = process.env.DATA_DIR || path.join(__dirname, "..", "data");
process.env.UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, "..", "uploads");
process.env.JWT_SECRET = process.env.JWT_SECRET || "unused-here";
require("./core").seed().seed();
