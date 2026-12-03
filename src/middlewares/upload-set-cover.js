const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { badRequest, AppError } = require('../errors/app-error');

const TYPES = { 'image/png': '.png', 'image/jpeg': '.jpg' };
const COVER_DIR = path.join(__dirname, '..', '..', 'uploads', 'covers');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(COVER_DIR, { recursive: true });
    cb(null, COVER_DIR);
  },
  filename: (req, file, cb) => cb(null, `set-${req.params.id}-${crypto.randomUUID()}${TYPES[file.mimetype]}`),
});

const upload = multer({
  storage,
  limits: { fileSize: 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (TYPES[file.mimetype]) return cb(null, true);
    return cb(badRequest('INVALID_FILE_TYPE', 'cover must be a PNG or JPEG picture'));
  },
}).single('cover');

function uploadSetCover(req, res, next) {
  upload(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') return next(new AppError(413, 'FILE_TOO_LARGE', 'cover must be at most 1 MB'));
      return next(badRequest('INVALID_UPLOAD', 'send one picture in the form field "cover"'));
    }
    if (error) return next(error);
    if (!req.file) return next(badRequest('COVER_REQUIRED', 'send one picture in the form field "cover"'));
    return next();
  });
}

module.exports = uploadSetCover;
