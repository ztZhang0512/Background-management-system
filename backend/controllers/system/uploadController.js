const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../public/uploads'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  }
});

const upload = multer({ storage });

module.exports = {
  uploadSingle: [upload.single('file'), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ code: 400, message: '没有文件被上传' });
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    res.json({ code: 0, data: { url: fileUrl }, message: '上传成功' });
  }]
};
