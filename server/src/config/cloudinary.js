const { v2: cloudinary } = require("cloudinary");

// UPLOAD_PROVIDER=mock lets development and tests run without a Cloudinary account.
const isMockUpload = process.env.UPLOAD_PROVIDER === "mock";

if (isMockUpload && process.env.NODE_ENV === "production") {
  throw new Error("UPLOAD_PROVIDER=mock discards uploaded files and cannot be used in production");
}

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

if (isMockUpload) {
  cloudinary.uploader.destroy = async () => ({ result: "ok" });
}

module.exports = cloudinary;
module.exports.isMockUpload = isMockUpload;
