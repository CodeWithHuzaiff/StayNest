const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env") });
const mongoose = require("mongoose");
const Listing = require("../models/listing");
const sampleListings = require("../init/data.js");

const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");
const geocoder = mbxGeocoding({ accessToken: process.env.MAP_TOKEN });

const dbUrl = process.env.ATLASDB_URL;

async function seedDB() {
  try {
    await mongoose.connect(dbUrl);
    console.log("Mongo connected");

    await Listing.deleteMany({});
    console.log("Old listings removed");

    for (const listing of sampleListings) {
      try {
        const geoData = await geocoder
          .forwardGeocode({
            query: `${listing.location}, ${listing.country}`,
            limit: 1,
          })
          .send();

        if (!geoData.body.features.length) {
          console.log("No geocode result for:", listing.location);
          continue;
        }

        const geometry = geoData.body.features[0].geometry;

        const newListing = new Listing({
          ...listing,
          geometry,
        });

        await newListing.save();
        console.log("Saved:", listing.location);
      } catch (err) {
        console.error("Error with:", listing.location, err.message);
      }
    }

    console.log("Seeding complete");
  } catch (err) {
    console.error("Seed failed:", err);
  } finally {
    await mongoose.connection.close();
  }
}

seedDB();