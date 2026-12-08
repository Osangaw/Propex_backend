const Home = require("../models/home");
const User = require("../models/user");
const { uploadFile } = require("../util/cloudinary");

exports.createHome = async (req, res) => {
  try {
    // 1. Enforce authentication before processing file uploads
    const userId = req.user?._id || req.user?.id;
    if (!userId) {
      return res
        .status(401)
        .json({ message: "Please sign in to publish a property listing." });
    }

    const {
      title,
      description,
      price,
      category,
      propertyType,
      country,
      location,
      address,
      bedrooms,
      bathrooms,
      garage,
      phoneNumber,
    } = req.body;

    // 2. Resolve and require a valid agent contact number
   let agentPhone = String(
      phoneNumber || req.user?.phoneNumber || ""
    ).trim();

    if (!agentPhone) {
      const agent = await User.findById(userId).select("phoneNumber");
      if (agent?.phoneNumber !== undefined && agent?.phoneNumber !== null) {
        agentPhone = String(agent.phoneNumber).trim();
      }
    }
    if (!agentPhone) {
      return res.status(400).json({
        message: "A contact phone number is required so seekers can reach you.",
      });
    }

    // 3. Upload images to Cloudinary
    let processedImages = [];
    let mainImage = "";

    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.map((file) => uploadFile(file.path));
      const uploadResults = await Promise.all(uploadPromises);

      processedImages = uploadResults
        .filter((result) => result !== undefined)
        .map((result) => ({
          img: result.uri,
          public_id: result.public_id,
        }));

      mainImage = processedImages.length > 0 ? processedImages[0].img : "";
    }

    const newHome = new Home({
      title,
      description,
      price,
      category,
      propertyType: propertyType || "Duplex",
      country: country || "Nigeria",
      location,
      address,
      bedrooms,
      bathrooms,
      garage,
      phoneNumber: agentPhone,
      createdBy: userId,
      image: mainImage,
      images: processedImages,
    });

    const savedHome = await newHome.save();

    return res.status(201).json({
      message: "New property listed successfully",
      home: savedHome,
    });
  } catch (e) {
    console.error("Error in adding home:", e.message);
    return res.status(500).json({ message: "Internal server error" });
  }
};

exports.findOneHome = async (req, res) => {
  try {
    const { id } = req.params;

    const findHome = await Home.findById(id).populate({
      path: "createdBy",
      select: "name email phoneNumber",
      strictPopulate: false,
    });

    if (!findHome) {
      return res.status(404).json({ message: "Home not found" });
    }

    return res.status(200).json({
      message: "Home found successfully",
      home: findHome,
    });
  } catch (e) {
    console.error("FindOne Error:", e.message);
    return res.status(500).json({ message: "Error finding home details" });
  }
};

exports.allHomes = async (req, res) => {
  try {
    const homes = await Home.find().sort({ createdAt: -1 });
    return res.status(200).json({ homes });
  } catch (e) {
    console.error("AllHomes Error:", e.message);
    return res.status(500).json({ message: "Internal server error" });
  }
};

// --- GET LOGGED-IN USER'S OWN LISTINGS ---
exports.getMyHomes = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const homes = await Home.find({ createdBy: userId }).sort({ createdAt: -1 });
    return res.status(200).json({ homes });
  } catch (e) {
    console.error("GetMyHomes Error:", e.message);
    return res.status(500).json({ message: "Failed to fetch your listings" });
  }
};

// --- UPDATE LISTING (OWNER ONLY) ---
exports.updateHome = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?._id || req.user?.id;

    const home = await Home.findById(id);
    if (!home) {
      return res.status(404).json({ message: "Property not found" });
    }

    if (home.createdBy?.toString() !== userId.toString()) {
      return res
        .status(403)
        .json({ message: "You are not authorized to edit this property." });
    }

    const {
      title,
      description,
      price,
      category,
      propertyType,
      country,
      location,
      address,
      bedrooms,
      bathrooms,
      garage,
      phoneNumber,
    } = req.body;

    // Optional: Append new photos if uploaded during edit
    let updatedImages = [...(home.images || [])];
    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.map((file) => uploadFile(file.path));
      const uploadResults = await Promise.all(uploadPromises);
      const newPhotos = uploadResults
        .filter(Boolean)
        .map((r) => ({ img: r.uri, public_id: r.public_id }));
      updatedImages = [...updatedImages, ...newPhotos];
    }

    home.title = title ?? home.title;
    home.description = description ?? home.description;
    home.price = price ?? home.price;
    home.category = category ?? home.category;
    home.propertyType = propertyType ?? home.propertyType;
    home.country = country ?? home.country;
    home.location = location ?? home.location;
    home.address = address ?? home.address;
    home.bedrooms = bedrooms ?? home.bedrooms;
    home.bathrooms = bathrooms ?? home.bathrooms;
    home.garage = garage ?? home.garage;
    if (phoneNumber) home.phoneNumber = String(phoneNumber).trim();
    home.images = updatedImages;
    home.image = updatedImages.length > 0 ? updatedImages[0].img : home.image;

    const updatedHome = await home.save();

    return res.status(200).json({
      message: "Property updated successfully",
      home: updatedHome,
    });
  } catch (e) {
    console.error("UpdateHome Error:", e.message);
    return res.status(500).json({ message: "Failed to update property" });
  }
};

// --- DELETE LISTING (OWNER ONLY) ---
exports.deleteHome = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?._id || req.user?.id;

    const home = await Home.findById(id);
    if (!home) {
      return res.status(404).json({ message: "Property not found" });
    }

    if (home.createdBy?.toString() !== userId.toString()) {
      return res
        .status(403)
        .json({ message: "You are not authorized to delete this property." });
    }

    await Home.findByIdAndDelete(id);

    return res.status(200).json({
      message: "Property deleted successfully",
      deletedId: id,
    });
  } catch (e) {
    console.error("DeleteHome Error:", e.message);
    return res.status(500).json({ message: "Failed to delete property" });
  }
};
// --- TOGGLE BOOKMARK ON A LISTING ---
exports.toggleBookmark = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { id } = req.params; // Home ID

    const home = await Home.findById(id).select("_id");
    if (!home) {
      return res.status(404).json({ message: "Property not found" });
    }

    const user = await User.findById(userId).select("bookmarks");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const alreadyBookmarked = (user.bookmarks || []).some(
      (bookmarkId) => bookmarkId.toString() === id.toString()
    );

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      alreadyBookmarked
        ? { $pull: { bookmarks: id } }
        : { $addToSet: { bookmarks: id } },
      { new: true }
    ).populate({
      path: "bookmarks",
      options: { sort: { createdAt: -1 } },
    });

    return res.status(200).json({
      message: alreadyBookmarked
        ? "Removed from saved listings"
        : "Saved to bookmarks",
      bookmarks: updatedUser.bookmarks,
      bookmarkIds: updatedUser.bookmarks.map((item) => item._id),
    });
  } catch (e) {
    console.error("ToggleBookmark Error:", e.message);
    return res.status(500).json({ message: "Failed to update bookmark" });
  }
};

// --- GET ALL BOOKMARKED LISTINGS FOR LOGGED-IN USER ---
exports.getBookmarkedHomes = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const user = await User.findById(userId)
      .select("bookmarks")
      .populate({
        path: "bookmarks",
        options: { sort: { createdAt: -1 } },
      });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    return res.status(200).json({
      homes: user.bookmarks || [],
      bookmarkIds: (user.bookmarks || []).map((item) => item._id),
    });
  } catch (e) {
    console.error("GetBookmarkedHomes Error:", e.message);
    return res.status(500).json({ message: "Failed to load saved listings" });
  }
};