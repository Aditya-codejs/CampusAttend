const Subject = require('../models/Subject');
const { sendSuccess, sendError } = require('../utils/apiResponse');

// Re-export subject-specific routes from departmentController
const { getSubjects, createSubject, updateSubject, deleteSubject } = require('./departmentController');

module.exports = { getSubjects, createSubject, updateSubject, deleteSubject };
