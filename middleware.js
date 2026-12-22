const mongoose = require("mongoose");
const Listing = require("./models/listing");
const Review = require("./models/review.js");
const ExpressError = require("./utils/ExpressError.js");
const { listingSchema,reviewSchema } = require("./schema.js");

module.exports.isLoggedIn = (req, res, next) => {
  if (!req.isAuthenticated()) {
    req.session.redirectUrl = req.originalUrl;
    req.flash("error", "You must be logged in first!");
    return res.redirect("/login");
  }
  next();
};

module.exports.saveRedirectUrl = (req, res, next) => {
  if (req.session.redirectUrl) {
    res.locals.redirectUrl = req.session.redirectUrl;
  }
  next();
};

module.exports.isAuthor = async (req, res, next) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    req.flash("error", "Listing Not Found!");
    return res.redirect("/listings");
  }
  const listing = await Listing.findById(id);
  if (!listing) {
    req.flash("error", "Listing Not Found!");
    return res.redirect("/listings");
  }
  if (!listing.author || !listing.author.equals(res.locals.currentUser._id)) {
    req.flash("error", "You aren't the owner of Listing!");
    return res.redirect(`/listings/${id}`);
  }
  req.listing = listing;
  next();
};
module.exports.listingValidation = (req, res, next) => {
  let { error } = listingSchema.validate(req.body);
  if (error) {
    let allErr = error.details.map((el) => el.message).join(","); //For Additional Details..
    throw new ExpressError(400, allErr);
  } else {
    next();
  }
};

module.exports.reviewValidation = (req, res, next) => {
  let { error } = reviewSchema.validate(req.body);
  if (error) {
    let allErr = error.details.map((el) => el.message).join(","); //For Additional Details..
    throw new ExpressError(400, allErr);
  } else {
    next();
  }
};

module.exports.isReviewAuthor = async (req, res, next) => {
  const { id, reviewId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(reviewId)) {
    req.flash("error", "Review Not Found!");
    return res.redirect(`/listings/${id}`);
  }
  const review = await Review.findById(reviewId);
  if (!review) {
    req.flash("error", "Review Not Found!");
    return res.redirect(`/listings/${id}`);
  }
  if (!review.author || !review.author.equals(res.locals.currentUser._id)) {
    req.flash("error", "You aren't the owner of Review!");
    return res.redirect(`/listings/${id}`);
  }
  next();
};
