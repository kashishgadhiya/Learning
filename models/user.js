const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  email: { type: String, index: true },
  primaryEmail: { type: String, index: true },
  firstName: String,
  lastName: String,
  isLoyaltyApply: { type: Boolean, default: false },
});

module.exports = mongoose.model("User", userSchema);
