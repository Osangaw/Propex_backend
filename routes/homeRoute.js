const express = require("express");
const {
  createHome,
  findOneHome,
  allHomes,
  getMyHomes,
  updateHome,
  deleteHome,
  getBookmarkedHomes,
  toggleBookmark,
} = require("../controllers/home");
const multer = require("multer");
const validate = require("../validators/validate");
const { homevalidator } = require("../validators/home");
const { auth } = require("../middleware");

const router = express.Router();

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + "-" + file.originalname.replace(/\s+/g, "-"));
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 },
});

router.post(
  "/create",
  auth,
  upload.array("images"),
  validate(homevalidator),
  createHome,
);
router.get("/home/:id", findOneHome);
router.get("/all", allHomes);
router.get("/my-listings", auth, getMyHomes);
router.put("/home/:id", auth, upload.array("images"), updateHome);
router.delete("/home/:id", auth, deleteHome);
router.get("/bookmarks", auth, getBookmarkedHomes);
router.post("/bookmark/:id", auth, toggleBookmark);
module.exports = router;
