const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const Profile = require("../models/profile.js");
const User = require("../models/user.js");
const { isLoggedIn } = require("../utils/middleware.js");

// contacts route (public developer contact card)
router.get(
  "/contacts",
  wrapAsync(async (req, res, next) => {
    const user = await Profile.findOne().lean();
    if (!user) {
      return next(new ExpressError(404, "Contact info not found"));
    }
    res.render("contacts.ejs", { user });
  })
);

// profile route (logged-in user's own account)
router.get("/", isLoggedIn, (req, res) => {
  res.render("profile.ejs", { user: req.user });
});

// Edit profile routes
router.get("/edit", isLoggedIn, (req, res) => {
  res.render("profileEdit.ejs", { user: req.user });
});

router.get("/edit/:id", isLoggedIn, (req, res) => {
  if (req.params.id !== String(req.user._id)) {
    req.flash("error", "You can only edit your own profile!");
    return res.redirect("/profile");
  }
  res.render("profileEdit.ejs", { user: req.user });
});

router.put(
  "/",
  isLoggedIn,
  wrapAsync(async (req, res) => {
    const { name, phone, location, password } = req.body;
    if (!password) {
      req.flash("error", "Password is required to save changes.");
      return res.redirect("/profile/edit");
    }

    const { user: authenticatedUser } = await req.user.authenticate(password);
    if (!authenticatedUser) {
      req.flash("error", "Incorrect Password!!");
      return res.redirect("/profile/edit");
    }

    const updatedFields = {
      name: typeof name === "string" ? name.trim() : "",
      phone: typeof phone === "string" ? phone.trim() : "",
      location: typeof location === "string" ? location.trim() : "",
    };

    await User.findByIdAndUpdate(req.user._id, updatedFields, {
      runValidators: true,
    });

    req.flash("success", "Profile Updated");
    res.redirect("/profile");
  })
);

module.exports = router;