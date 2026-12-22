const mongoose = require("mongoose");

const reservationSchema = new mongoose.Schema({
  reservationId: { type: String, required: true },
  hotelId: String,
  emailId: String,
  primaryEmailId: String,
  pmsEmailId: String,
  arrivalDate: Date,
  departureDate: Date,
  nights: Number,
  status: String,
});

module.exports = mongoose.model("Reservation", reservationSchema);
