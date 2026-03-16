const express = require("express");

const router = express.Router();

const {
  createTask,
  getTasks,
  getMyTasks,
  getAcceptedTasks,
  acceptTask,
  completeTask,
  deleteTask,
  sendOffer
} = require("../controllers/taskController");

const authMiddleware = require("../middleware/authMiddleware");


// Create a task
router.post("/", authMiddleware, createTask);


// Get all tasks
router.get("/", getTasks);


// Get tasks posted by logged-in user
router.get("/mytasks", authMiddleware, getMyTasks);


// Get tasks accepted by helper
router.get("/accepted", authMiddleware, getAcceptedTasks);


// Accept a task
router.put("/:id/accept", authMiddleware, acceptTask);


// Complete a task
router.put("/:id/complete", authMiddleware, completeTask);
// Delete a task
router.delete("/:id", authMiddleware, deleteTask);

// Offer a task
router.post("/:id/offer",authMiddleware,sendOffer);

module.exports = router;