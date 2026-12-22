const mongoose = require("mongoose");
const Listing = require("../models/listing.js");
const { cloudinary } = require("../cloudConfig.js");
//setup the Geocoding
const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");
const mapToken = process.env.MAP_TOKEN;
const geocodingClient = mbxGeocoding({ accessToken: mapToken });

const LISTINGS_PER_PAGE = 9;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// INDEX
module.exports.index = async (req, res) => {
  const searchQuery = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const rawPage = parseInt(req.query.page, 10);
  let page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

  const filter = {};
  if (searchQuery) {
    const regex = new RegExp(escapeRegex(searchQuery), "i");
    filter.$or = [{ title: regex }, { location: regex }, { country: regex }];
  }

  const totalListings = await Listing.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(totalListings / LISTINGS_PER_PAGE));
  if (page > totalPages) {
    page = totalPages;
  }

  const listings = await Listing.find(filter)
    .select("title description price location country image author")
    .skip((page - 1) * LISTINGS_PER_PAGE)
    .limit(LISTINGS_PER_PAGE)
    .lean();

  res.render("index.ejs", {
    listings,
    currentPage: page,
    totalPages,
    totalListings,
    searchQuery,
  });
};

// NEW
module.exports.renderNewForm = (req, res) => {
  res.render("new.ejs");
};

// CREATE
module.exports.createListing = async (req, res) => {
  const response = await geocodingClient
    .forwardGeocode({
      query: req.body.listing.location,
      limit: 1,
    })
    .send();

  if (!response.body.features || response.body.features.length === 0) {
    if (req.file && req.file.filename) {
      await cloudinary.uploader.destroy(req.file.filename).catch(() => {});
    }
    req.flash("error", "Location not found. Please enter a more specific location.");
    return res.redirect("/listings/new");
  }

  const { title, description, price, location, country } = req.body.listing;
  const data = new Listing({
    title,
    description,
    price,
    location,
    country,
    author: req.user._id,
    geometry: response.body.features[0].geometry,
  });

  if (req.file) {
    data.image = {
      filename: req.file.filename,
      url: req.file.path,
    };
  }

  await data.save();

  req.flash("success", "Listing Created Successfully!!");
  res.redirect("/listings");
};

// SHOW
module.exports.showListing = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    req.flash("error", "Listing Not Found");
    return res.redirect("/listings");
  }

  const attach = await Listing.findById(id)
    .populate({
      path: "reviews",
      populate: {
        path: "author",
        select: "username",
      },
    })
    .populate("author", "username");

  if (!attach) {
    req.flash("error", "Listing Not Found");
    return res.redirect("/listings");
  }

  res.render("show.ejs", { attach, useMap: true });
};

// EDIT
module.exports.editListing = async (req, res) => {
  const target = req.listing || (await Listing.findById(req.params.id));
  if (!target) {
    req.flash("error", "Listing Not Found");
    return res.redirect("/listings");
  }

  let originalImageUrl = (target.image && target.image.url) || "";
  if (
    originalImageUrl.includes("res.cloudinary.com") &&
    originalImageUrl.includes("/upload/")
  ) {
    originalImageUrl = originalImageUrl.replace("/upload/", "/upload/h_300,w_250/");
  }

  res.render("edit.ejs", { target, originalImageUrl });
};

// UPDATE
module.exports.updateListing = async (req, res) => {
  const { id } = req.params;
  const existing = req.listing || (await Listing.findById(id));
  if (!existing) {
    req.flash("error", "Listing Not Found");
    return res.redirect("/listings");
  }

  const { title, description, price, location, country } = req.body.listing;
  const updateData = {
    title,
    description,
    price,
    location,
    country,
  };

  if (location !== existing.location || country !== existing.country) {
    const response = await geocodingClient
      .forwardGeocode({
        query: `${location}, ${country}`,
        limit: 1,
      })
      .send();

    if (response.body.features && response.body.features.length > 0) {
      updateData.geometry = response.body.features[0].geometry;
    }
  }

  let oldImageFilename = null;
  if (typeof req.file !== "undefined") {
    if (
      existing.image &&
      existing.image.filename &&
      existing.image.filename !== "listingimage"
    ) {
      oldImageFilename = existing.image.filename;
    }
    updateData.image = {
      url: req.file.path,
      filename: req.file.filename,
    };
  }

  await Listing.findByIdAndUpdate(id, updateData, {
    runValidators: true,
    new: true,
  });

  if (oldImageFilename) {
    await cloudinary.uploader.destroy(oldImageFilename).catch((err) => {
      console.error("Failed to remove old Cloudinary image:", err.message);
    });
  }

  req.flash("success", "Listing Updated Successfully!!");
  res.redirect(`/listings/${id}`);
};

// DELETE
module.exports.deleteListing = async (req, res) => {
  const { id } = req.params;
  await Listing.findByIdAndDelete(id);
  req.flash("success", "Listing Deleted Successfully!");
  res.redirect("/listings");
};