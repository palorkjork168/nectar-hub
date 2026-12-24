const crypto = require("crypto");
const path = require("path");
const multer = require("multer");
const cloudinary = require("../config/cloudinary");

// Reads and discards the file, returning the same fields as the Cloudinary storage
const mockStorage = (folder) => ({
  _handleFile(req, file, cb) {
    let size = 0;
    file.stream.on("data", (chunk) => { size += chunk.length; });
    file.stream.on("error", cb);
    file.stream.on("end", () => {
      const filename = `${folder}/${crypto.randomUUID()}`;
      cb(null, { path: `https://uploads.invalid/${filename}`, filename, size });
    });
  },
  _removeFile(req, file, cb) {
    cb(null);
  },
});

// Streams the file to Cloudinary and exposes its URL as `path` and its public id as `filename`
const cloudinaryStorage = (params) => ({
  _handleFile(req, file, cb) {
    const upload = cloudinary.uploader.upload_stream(params, (err, result) => {
      if (!err) {
        return cb(null, { path: result.secure_url, filename: result.public_id, size: result.bytes });
      }
      console.error("[Upload] Cloudinary rejected the upload:", err.message || err);
      const error = new Error(err.http_code === 400 ? "This file could not be processed. Please try another one." : "File upload is unavailable. Please try again later.");
      error.statusCode = err.http_code === 400 ? 400 : 502;
      cb(error);
    });
    file.stream.on("error", (err) => upload.destroy(err));
    file.stream.pipe(upload);
  },
  _removeFile(req, file, cb) {
    if (!file.filename) return cb(null);
    const { resource_type, type } = params;
    cloudinary.uploader.destroy(file.filename, { resource_type, type, invalidate: true }).then(() => cb(null), cb);
  },
});

const avatarStorage = cloudinary.isMockUpload ? mockStorage("avatars") : cloudinaryStorage({
  folder: "sakol-universe/avatars",
  allowed_formats: ["jpg", "jpeg", "png", "webp"],
  transformation: [
    {
      width: 500,
      height: 500,
      crop: "fill",
    },
  ],
});

const resumeStorage = cloudinary.isMockUpload ? mockStorage("resumes") : cloudinaryStorage({
  folder: "sakol-universe/resumes",
  resource_type: "raw",
  type: "authenticated",
});

const DANGEROUS_EXTENSIONS = [
  ".exe", ".bat", ".cmd", ".sh", ".bash", ".php", ".phtml", ".pl", ".py", ".js", ".vbs", ".jar", ".msi"
];

function isSafeFilename(filename) {
  if (!filename || typeof filename !== "string") return false;
  // Reject null bytes, path traversal
  if (filename.includes("\0") || filename.includes("..") || filename.includes("/") || filename.includes("\\")) {
    return false;
  }
  const lower = filename.toLowerCase();
  for (const dangerous of DANGEROUS_EXTENSIONS) {
    if (lower.includes(dangerous)) {
      return false;
    }
  }
  return true;
}

const avatarFileFilter = (req, file, cb) => {
  if (!isSafeFilename(file.originalname)) {
    return cb(new Error("Dangerous or invalid file name detected"));
  }

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  const allowedExts = [".jpg", ".jpeg", ".png", ".webp"];
  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedTypes.includes(file.mimetype) && allowedExts.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error("Only JPG, PNG and WEBP images are allowed"));
  }
};

const resumeFileFilter = (req, file, cb) => {
  if (!isSafeFilename(file.originalname)) {
    return cb(new Error("Dangerous or invalid file name detected"));
  }

  const allowedTypes = ["application/pdf"];
  const ext = path.extname(file.originalname).toLowerCase();

  if (allowedTypes.includes(file.mimetype) && ext === ".pdf") {
    cb(null, true);
  } else {
    cb(new Error("Only PDF files are allowed"));
  }
};

const avatarUpload = multer({
  storage: avatarStorage,
  fileFilter: avatarFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

const resumeUpload = multer({
  storage: resumeStorage,
  fileFilter: resumeFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

module.exports = {
  avatarUpload,
  resumeUpload,
  isSafeFilename,
};
