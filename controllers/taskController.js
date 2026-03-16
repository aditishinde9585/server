const Task = require("../models/Task");

// Create a new task – ab taskType required hai
exports.createTask = async (req, res) => {
  try {
    const { 
      title, description, category, payment, deadline, 
      taskType = "global",  // default global
      exactAddress = "", 
      location 
    } = req.body;

    // Basic validation
    if (!["nearby", "global"].includes(taskType)) {
      return res.status(400).json({ message: "taskType sirf 'nearby' ya 'global' ho sakta hai" });
    }

    if (taskType === "nearby" && (!location?.coordinates || location.coordinates.length !== 2)) {
      return res.status(400).json({ message: "Nearby task ke liye valid location (coordinates) chahiye" });
    }

    const task = await Task.create({
      title,
      description,
      category,
      payment,
      deadline,
      taskType,
      exactAddress: taskType === "nearby" ? exactAddress : "",
      location: location || { type: "Point", coordinates: [0, 0] },
      postedBy: req.user.id,
    });

    res.status(201).json(task);
  } catch (error) {
    console.error("Create task error:", error);
    res.status(500).json({ message: error.message || "Failed to create task" });
  }
};

// Get tasks – ab taskType ke basis pe filter + nearby geospatial
exports.getTasks = async (req, res) => {
  try {
    const { type = "global", lat, lng, maxDistance = 50000 } = req.query;

    let query = { status: "open" };

    if (type === "global") {
      query.taskType = "global";
    } 
    else if (type === "nearby") {
      const latNum = parseFloat(lat);
      const lngNum = parseFloat(lng);
      const maxDistNum = parseInt(maxDistance, 10);

      if (isNaN(latNum) || isNaN(lngNum) || isNaN(maxDistNum)) {
        return res.status(400).json({ message: "Invalid latitude, longitude ya maxDistance" });
      }

      if (!lat || !lng) {
        return res.status(400).json({
          message: "Latitude aur longitude chahiye nearby search ke liye"
        });
      }

      // Safety filters – purane/invalid docs crash na karein
      query.taskType = "nearby";
      query["location.type"] = "Point";
      query["location.coordinates"] = { $exists: true, $type: "array", $size: 2 };

      query.location = {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [lngNum, latNum]  // [lng, lat] – MongoDB order
          },
          $maxDistance: maxDistNum
        }
      };
    } 
    else {
      return res.status(400).json({ message: "Invalid type – 'global' ya 'nearby' chahiye" });
    }

    const tasks = await Task.find(query)
      .populate("postedBy", "name email location rating")
      .sort({ createdAt: -1 })
      .lean();  // .lean() faster response deta hai (plain JS objects)

    res.json(tasks);
  } catch (error) {
    console.error("Get tasks error:", error);
    res.status(500).json({ 
      message: error.message || "Failed to fetch tasks",
      errorDetails: process.env.NODE_ENV === "development" ? error.stack : undefined
    });
  }
};

// Accept task – thoda extra check add kiya (optional)
exports.acceptTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    const currentUser = req.user.id;

    if (task.postedBy.toString() === currentUser) {
      return res.status(400).json({ message: "You cannot accept your own task" });
    }

    if (task.helper) {
      return res.status(400).json({ message: "Task is already accepted" });
    }

    if (task.status !== "open") {
      return res.status(400).json({ message: "Task is no longer available" });
    }

    // Optional: Agar nearby task hai toh future mein distance check kar sakte ho
    // Abhi skip kar rahe hain

    task.helper = currentUser;
    task.status = "accepted";
    await task.save();

    res.json({ message: "Task accepted successfully", task });
  } catch (error) {
    console.error("Accept task error:", error);
    res.status(500).json({ message: error.message || "Failed to accept task" });
  }
};

// Baaki functions same rahe (completeTask, getMyTasks, getAcceptedTasks, deleteTask)
// Inme koi change nahi chahiye abhi, toh copy-paste kar lena

// Complete task (only helper)
exports.completeTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    if (!task.helper || task.helper.toString() !== req.user.id) {
      return res.status(403).json({ message: "Only assigned helper can complete" });
    }

    if (task.status === "completed") {
      return res.status(400).json({ message: "Task already completed" });
    }

    task.status = "completed";
    await task.save();

    res.json({ message: "Task marked as completed", task });
  } catch (error) {
    console.error("Complete task error:", error);
    res.status(500).json({ message: error.message || "Failed to complete task" });
  }
};

// My posted tasks (owner)
exports.getMyTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ postedBy: req.user.id })
      .populate("helper", "name email rating")
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    console.error("Get my tasks error:", error);
    res.status(500).json({ message: error.message || "Failed to fetch your tasks" });
  }
};

// My accepted tasks (helper)
exports.getAcceptedTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ helper: req.user.id })
      .populate("postedBy", "name email rating")
      .sort({ createdAt: -1 });

    res.json(tasks);
  } catch (error) {
    console.error("Get accepted tasks error:", error);
    res.status(500).json({ message: error.message || "Failed to fetch accepted tasks" });
  }
};

// Delete task (only owner + open status)
exports.deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    if (task.postedBy.toString() !== req.user.id) {
      return res.status(403).json({ message: "You are not authorized to delete this task" });
    }

    if (task.status !== "open") {
      return res.status(400).json({ message: "Cannot delete accepted or completed tasks" });
    }

    await Task.findByIdAndDelete(req.params.id);

    res.json({ message: "Task deleted successfully" });
  } catch (error) {
    console.error("Delete task error:", error);
    res.status(500).json({ message: error.message || "Server error while deleting task" });
  }
};

exports.sendOffer = async (req,res)=>{

try{

const { price } = req.body;

const task = await Task.findById(req.params.id);

task.offer = price;

await task.save();

res.json({message:"Offer sent",task});

}catch(err){

res.status(500).json({message:"Offer failed"});

}

};