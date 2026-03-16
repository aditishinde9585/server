const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({

  name: {
    type: String,
    required: true,
    trim: true
  },

  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },

  password: {
    type: String,
    required: false, // Google OAuth users ke liye password optional
    select: false
  },

  skills: {
    type: [String],
    default: []
  },

  bio: {
    type: String,
    default: ""
  },

  helpsAccepted: {
    type: Number,
    default: 0
  },

  // ⭐ Wallet balance
  wallet: {
    type: Number,
    default: 0
  },

  // Geo location
  location: {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point"
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      default: [0, 0]
    }
  },

  rating: {
    type: Number,
    default: 0
  }

},
{
  timestamps: true
});

// Geo index for nearby helper search
userSchema.index({ location: "2dsphere" });

module.exports = mongoose.model("User", userSchema);