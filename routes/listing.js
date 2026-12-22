const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { listingValidation, isLoggedIn, isAuthor } = require("../utils/middleware.js");
const listingController = require("../controllers/listing.js");
const multer=require("multer")
const {storage}=require("../cloudConfig.js")
const upload = multer({
  storage,
  limits: { fileSize: 4 * 1024 * 1024 }, // keep under Vercel's 4.5 MB body limit
});

// INDEX & CREATE
router
  .route("/")
  .get(wrapAsync(listingController.index))
  .post(
    isLoggedIn,
    upload.single("listing[imageUrl]"),
    listingValidation,
    wrapAsync(listingController.createListing)
  );

// NEW,UPDATE 
router.get("/new", isLoggedIn, listingController.renderNewForm);

// SHOW
router
  .route("/:id")
  .get(wrapAsync(listingController.showListing))
  .put(
    isLoggedIn,
    isAuthor,
    upload.single("listing[imageUrl]"),  //multer parse images
    listingValidation,
    wrapAsync(listingController.updateListing)
  )
  .delete(isLoggedIn, isAuthor, wrapAsync(listingController.deleteListing));

// EDIT
router.get(
  "/:id/edit",
  isLoggedIn,
  isAuthor,
  wrapAsync(listingController.editListing)
);

module.exports = router;
