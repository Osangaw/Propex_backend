const cloudinary = require("cloudinary").v2; // Use v2 explicitly
const fs = require("fs");

cloudinary.config({
  cloud_name: "dsm2zoosd",
  api_key: "176928677163175",
  api_secret: "EZLhwIM6Y8K9DtAOQJS8dysDmRQ",
  secure: true,
});

const uploadFile = async (filePath, folder = "homelisting_pro") => {
  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder: folder,
      resource_type: "auto", // Logic: Ensures it detects it as an image
      transformation: [{ width: 1000, crop: "limit" }],
    });

    // Cleanup: Delete from local 'uploads' folder
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    console.log("Cloudinary Result:", result);
    return { uri: result.secure_url, public_id: result.public_id };
  } catch (err) {
    console.error("Cloudinary Upload Error:", err.message);
    // Cleanup local file even on error
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    return undefined;
  }
};

module.exports = { uploadFile };
