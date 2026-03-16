const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    required: true,
  },
  category: {
    type: String,
    trim: true,
  },

  // 🔥 Location (GeoJSON format – already good for $near queries)
  location: {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point",
    },
    coordinates: {
      type: [Number], // MUST be [longitude, latitude]
      default: [0, 0],
    },
    address: {
      type: String, // optional: human-readable (e.g. "Andheri West, Mumbai")
      trim: true,
    },
  },

  // 🔥 NEW: Task type – user choose karega post time par
  taskType: {
    type: String,
    enum: ["nearby", "global"],
    default: "global",          // purane tasks ke liye safe default
    required: true,
  },

  // 🔥 NEW: Nearby tasks ke liye optional detailed address (privacy ke liye helper ko accept ke baad hi dikhana better)
  exactAddress: {
    type: String,
    trim: true,
    default: "",
  },

  payment: {
    type: Number,
    default: 0,
    min: 0,
  },
  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  helper: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null,
  },
  status: {
    type: String,
    enum: ["open", "accepted", "completed"],
    default: "open",
  },
  deadline: {
    type: Date,
  },
  reviewed: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },

  offer:{
  type:Number,
  default:null
}
});

// 2dsphere index – geospatial queries ke liye zaroori (already tha, rakha hai)
taskSchema.index({ location: "2dsphere" });

// Optional: Agar frequently taskType + status pe search karoge toh yeh compound index helpful
taskSchema.index({ taskType: 1, status: 1 });

module.exports = mongoose.model("Task", taskSchema);