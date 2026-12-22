const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const Profile = require("../models/profile.js");
const { isLoggedIn } = require("../middleware.js");

// contacts route (public)
router.get(
  "/contacts",
  wrapAsync(async (req, res, next) => {
    const user = await Profile.findOne();
    if (!user) {
      return next(new ExpressError(404, "Contact info not found"));
    }
    res.render("contacts.ejs", { user });
  })
);

// profile route
router.get(
  "/",
  isLoggedIn,
  wrapAsync(async (req, res, next) => {
    const user = await Profile.findOne();
    if (!user) {
      return next(new ExpressError(404, "User not found"));
    }
    res.render("profile.ejs", { user });
  })
);

// Edit profile route
router.get(
  "/edit/:id",
  isLoggedIn,
  wrapAsync(async (req, res, next) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ExpressError(404, "Profile not found"));
    }
    const user = await Profile.findById(id);
    if (!user) {
      return next(new ExpressError(404, "Profile not found"));
    }
    res.render("profileEdit.ejs", { user });
  })
);

router.put(
  "/",
  isLoggedIn,
  wrapAsync(async (req, res, next) => {
    const user = await Profile.findOne();
    if (!user) {
      return next(new ExpressError(404, "Profile not found"));
    }
    const { name, phone, location, password } = req.body;

    if (user.password !== password) {
      req.flash("error", "Incorrect Password!!");
      return res.redirect(`/profile/edit/${user._id}`);
    }

    user.name = name;
    user.phone = phone;
    user.location = location;

    await user.save();
    req.flash("success", "Profile Updated");
    res.redirect("/profile");
  })
);

module.exports = router;