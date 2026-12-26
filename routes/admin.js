const express = require("express");
const mongoose = require("mongoose");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn, isAdmin } = require("../utils/middleware.js");
const User = require("../models/user.js");
const Listing = require("../models/listing.js");
const Review = require("../models/review.js");

router.get(
  "/",
  isLoggedIn,
  isAdmin,
  wrapAsync(async (req, res) => {
    const [users, listings, totalReviews, activeSessions] = await Promise.all([
      User.find()
        .select("username email name phone location")
        .sort({ username: 1 })
        .lean(),
      Listing.find()
        .select("title location country price author")
        .sort({ title: 1 })
        .lean(),
      Review.countDocuments(),
      mongoose.connection.db
        ? mongoose.connection.db
            .collection("sessions")
            .countDocuments()
            .catch(() => null)
        : Promise.resolve(null),
    ]);

    const listingsByAuthor = new Map();
    const userIds = new Set(users.map((u) => String(u._id)));
    const orphanListings = [];

    for (const listing of listings) {
      const authorId = listing.author ? String(listing.author) : null;
      if (!authorId || !userIds.has(authorId)) {
        orphanListings.push(listing);
        continue;
      }
      if (!listingsByAuthor.has(authorId)) {
        listingsByAuthor.set(authorId, []);
      }
      listingsByAuthor.get(authorId).push(listing);
    }

    const userRows = users.map((u) => ({
      ...u,
      listings: listingsByAuthor.get(String(u._id)) || [],
    }));

    res.render("admin.ejs", {
      stats: {
        totalUsers: users.length,
        totalListings: listings.length,
        totalReviews,
        activeSessions,
      },
      userRows,
      orphanListings,
    });
  })
);

module.exports = router;
