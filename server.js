const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");

const authRoutes = require("./routes/authRoutes");
const taskRoutes = require("./routes/taskRoutes");
const messageRoutes = require("./routes/messageRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const userRoutes = require("./routes/userRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const withdrawRoutes = require("./routes/withdrawRoutes"); // ⭐ NEW

const Message = require("./models/Message");

const http = require("http");
const { Server } = require("socket.io");

const passport = require("passport");
require("./config/passport");


// Connect MongoDB
connectDB();

const app = express();


// Middlewares
app.use(cors());
app.use(express.json());

app.use(passport.initialize());


// Routes
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/users", userRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/withdraw", withdrawRoutes); // ⭐ NEW ROUTE


// Health check route
app.get("/", (req, res) => {
  res.send("HelpX API Running");
});


// Create HTTP server
const server = http.createServer(app);


// Socket.IO setup
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});


// Socket events
io.on("connection", (socket) => {

  console.log("User connected:", socket.id);

  // Join chat room
  socket.on("join_room", (room) => {

    socket.join(room);

    console.log(`User ${socket.id} joined room: ${room}`);

  });


  // Send message
  socket.on("send_message", async (data) => {

    try {

      const { room, senderId, text } = data;

      if (!room || !senderId || !text) {
        return;
      }

      const message = await Message.create({
        taskId: room,
        sender: senderId,
        text
      });

      const populated = await message.populate("sender", "name");

      io.to(room).emit("receive_message", populated);

    } catch (error) {

      console.error("Socket message error:", error);

    }

  });


  socket.on("disconnect", () => {

    console.log("User disconnected:", socket.id);

  });

});


// Start server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {

  console.log(`Server running on port ${PORT}`);

});