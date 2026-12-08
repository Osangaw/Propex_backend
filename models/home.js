const mongoose = require("mongoose");

const homeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    price: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      enum: ["rent", "sale"],
      required: true,
    },
    propertyType: {
      type: String,
      enum: ["Duplex", "Apartment", "Bungalow", "Land", "Commercial"],
      default: "Duplex",
      trim: true,
    },
    country: {
      type: String,
      required: true,
      trim: true,
      default: "Nigeria",
    },
    location: {
      // City / State
      type: String,
      required: true,
      trim: true,
    },
    address: {
      // House No / Street
      type: String,
      required: true,
      trim: true,
    },
    bedrooms: {
      type: Number,
      default: 0,
    },
    bathrooms: {
      type: Number,
      default: 0,
    },
    garage: {
      type: Number,
      default: 0,
    },
    phoneNumber: {
      type: String,
      trim: true,
      default: "",
    },
    image: {
      type: String,
    },
    images: [
      {
        img: { type: String, required: true },
        public_id: { type: String },
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true }
);

const Home = mongoose.model("Home", homeSchema);
module.exports = Home;