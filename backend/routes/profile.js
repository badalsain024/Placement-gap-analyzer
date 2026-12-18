const express = require('express');
const router = express.Router();
const { getProfile, updateProfile, uploadAvatar, removeAvatar } = require('../controllers/profileController');
const { protect } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');

router.use(protect);
router.get('/', getProfile);
router.put('/', updateProfile);
router.post('/avatar', upload.single('avatar'), uploadAvatar);
router.delete('/avatar', removeAvatar);

module.exports = router;
