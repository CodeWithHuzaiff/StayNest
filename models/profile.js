const mongoose = require("mongoose");

const profileSchema = new mongoose.Schema({
  name: String,
  role: String,
  email: String,
  phone: String,
  note: String,
});

const Profile = mongoose.model("profile", profileSchema);
module.exports = Profile;

