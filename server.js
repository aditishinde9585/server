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
const withdrawRoutes = require("./routes/withdrawRoutes");

const Message = require("./models/Message");

const http = require("http");
const { Server } = require("socket.io");

const passport = require("passport");
require("./config/passport");


// Connect Database
connectDB();

const app = express();


// ⭐ CORS CONFIG (Vercel frontend allowed)

app.use(
  cors({
    origin: "https://helpx-plum.vercel.app",
    methods: ["GET", "POST", "PUT", "DELETE"],
    credentials: true
  })
);


// Middlewares
app.use(express.json());
app.use(passport.initialize());


// Routes
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/users", userRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/withdraw", withdrawRoutes);


// Health Check
app.get("/", (req, res) => {
  res.send("HelpX API Running");
});


// Create HTTP Server
const server = http.createServer(app);


// ⭐ Socket.IO Setup
const io = new Server(server, {
  cors: {
    origin: "https://helpx-plum.vercel.app",
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ["websocket", "polling"]
});


// ⭐ Socket Events
io.on("connection", (socket) => {

  console.log("User connected:", socket.id);


  // Join Chat Room
  socket.on("join_room", (room) => {

    socket.join(room);

    console.log(`User ${socket.id} joined room: ${room}`);

  });


  // Send Message
  socket.on("send_message", async (data) => {

    try {

      const { room, senderId, text } = data;

      if (!room || !senderId || !text) return;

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


// Start Server
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {

  console.log(`Server running on port ${PORT}`);

});