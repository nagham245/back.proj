const multer = require("multer");
const path = require("path");

const userStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads_users"); 
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, "user-" + uniqueSuffix + path.extname(file.originalname));
  }
});

function fileFilter(req, file, cb) {
  const allowedTypes = /jpeg|jpg|png|gif/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error("Only images with (jpeg, jpg, png, gif) formats are allowed"));
  }
}

const uploadUser = multer({
  storage: userStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, 
  fileFilter: fileFilter
});

module.exports = uploadUser;
