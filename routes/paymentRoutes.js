const express = require("express");
const router = express.Router();
const Razorpay = require("razorpay");
const crypto = require("crypto");

const Task = require("../models/Task");
const User = require("../models/User");

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET
});


// CREATE ORDER
router.post("/create-order", async (req, res) => {
  try {

    const { amount } = req.body;

    const options = {
      amount: amount,
      currency: "INR",
      receipt: "receipt_" + Date.now()
    };

    const order = await razorpay.orders.create(options);

    res.json(order);

  } catch (error) {

    console.error("Create order error:", error);

    res.status(500).json({
      message: "Failed to create Razorpay order"
    });

  }
});


// VERIFY PAYMENT
router.post("/verify-payment", async (req, res) => {

  try {

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      taskId
    } = req.body;

    const sign = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(sign.toString())
      .digest("hex");


    if (expectedSign === razorpay_signature) {

      // ⭐ Mark task as paid
      const task = await Task.findByIdAndUpdate(
        taskId,
        { paid: true },
        { new: true }
      );

      // ⭐ Add money to helper wallet
      if (task && task.helper) {

        await User.findByIdAndUpdate(
          task.helper,
          {
            $inc: { wallet: task.payment }
          }
        );

      }

      return res.json({
        success: true,
        message: "Payment verified successfully"
      });

    } else {

      return res.status(400).json({
        success: false,
        message: "Invalid signature"
      });

    }

  } catch (error) {

    console.error("Verify payment error:", error);

    res.status(500).json({
      message: "Payment verification failed"
    });

  }

});

module.exports = router;