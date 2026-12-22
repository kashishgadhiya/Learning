const mongoose = require("mongoose");

const hotelSchema = new mongoose.Schema({
  hotelId: { type: String, required: true, index: true },
  hotelName: String,
  city: String,
});

module.exports = mongoose.model("Hotel", hotelSchema);
