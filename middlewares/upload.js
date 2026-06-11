const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = (folder) => multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = path.join(__dirname, `../uploads/${folder}`);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    // Jika Flutter Web mengirim nama file tanpa ekstensi murni, default ke .png
    let ext = path.extname(file.originalname).toLowerCase();
    if (!ext || ext === '') {
      ext = '.png';
    }
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + ext);
  }
});

const fileFilter = (req, file, cb) => {
  // Jika tidak ada data berkas yang terdeteksi
  if (!file || !file.originalname || file.originalname === 'null' || file.originalname === 'undefined') {
    return cb(null, false);
  }

  const allowedExtensions = /jpeg|jpg|png|webp/;
  const ext = allowedExtensions.test(path.extname(file.originalname).toLowerCase());
  
  // SOLUSI FLUTTER WEB: Loloskan jika tipe mimetypenya adalah image ATAU bawaan browser web (application/octet-stream)
  const isWebBlob = file.mimetype === 'application/octet-stream';
  const mime = allowedExtensions.test(file.mimetype) || file.mimetype.startsWith('image/') || isWebBlob;

  if (ext || mime) {
    return cb(null, true); // File valid, terima!
  }
  
  cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', file.fieldname));
};

// Inisialisasi dasar Multer
const uploadProductRaw = multer({ storage: storage('products'), fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });
const uploadPaymentRaw = multer({ storage: storage('payments'), fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

// =========================================================================
// PERBAIKAN WRAPPER: Deteksi Validasi Secara Jujur & Transparan
// =========================================================================
const uploadProduct = (req, res, next) => {
  uploadProductRaw.single('image')(req, res, (err) => {
    if (err) {
      // Jika ukuran file melampaui batas maksimal (5MB)
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ success: false, message: 'Ukuran file maksimal adalah 5MB!' });
      }
      // Jika format file benar-benar rusak/bukan gambar sama sekali
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({ success: false, message: 'Format file tidak didukung! Pastikan yang Anda pilih adalah gambar.' });
      }
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
};

const uploadPayment = (req, res, next) => {
  uploadPaymentRaw.single('payment_proof')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ success: false, message: 'Ukuran bukti pembayaran maksimal 5MB!' });
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({ success: false, message: 'Format bukti pembayaran tidak valid! Harus berupa gambar.' });
      }
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
};

module.exports = { uploadProduct, uploadPayment };