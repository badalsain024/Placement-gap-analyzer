const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const { cloudinary, isConfigured } = require('../config/cloudinary');

exports.getProfile = async (req, res, next) => {
  try {
    let profile = await StudentProfile.findOne({ user: req.user._id });
    if (!profile) profile = await StudentProfile.create({ user: req.user._id });
    res.json({ user: req.user.toSafeObject(), profile });
  } catch (err) { next(err); }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const {
      name, college, degree, gradYear, phone,
      cgpa, tenth, twelfth, backlogs,
      role, domain, studyMinutes, timeline,
      projects, certs, skills, setupDone,
    } = req.body;

    // Update User fields
    const userUpdates = {};
    if (name    !== undefined) userUpdates.name    = name;
    if (college !== undefined) userUpdates.college = college;
    if (degree  !== undefined) userUpdates.degree  = degree;
    if (gradYear!== undefined) userUpdates.gradYear= gradYear;
    if (phone   !== undefined) userUpdates.phone   = phone;
    if (Object.keys(userUpdates).length) {
      await User.findByIdAndUpdate(req.user._id, userUpdates);
    }

    // Update StudentProfile fields
    const profileUpdates = {};
    if (cgpa         !== undefined) profileUpdates.cgpa         = cgpa;
    if (tenth        !== undefined) profileUpdates.tenth        = tenth;
    if (twelfth      !== undefined) profileUpdates.twelfth      = twelfth;
    if (backlogs     !== undefined) profileUpdates.backlogs     = backlogs;
    if (role         !== undefined) profileUpdates.role         = role;
    if (domain       !== undefined) profileUpdates.domain       = domain;
    if (studyMinutes !== undefined) profileUpdates.studyMinutes = studyMinutes;
    if (timeline     !== undefined) profileUpdates.timeline     = timeline;
    if (projects     !== undefined) profileUpdates.projects     = projects;
    if (certs        !== undefined) profileUpdates.certs        = certs;
    if (skills       !== undefined) profileUpdates.skills       = skills;
    if (setupDone    !== undefined) profileUpdates.setupDone    = setupDone;

    const profile = await StudentProfile.findOneAndUpdate(
      { user: req.user._id },
      profileUpdates,
      { new: true, upsert: true }
    );

    const updatedUser = await User.findById(req.user._id);
    res.json({ user: updatedUser.toSafeObject(), profile });
  } catch (err) { next(err); }
};

exports.uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No image file provided.' });
    if (!isConfigured) {
      return res.status(503).json({ message: 'Image upload is not configured. Add Cloudinary credentials to backend/.env' });
    }

    // Delete old avatar from Cloudinary
    if (req.user.avatarPublicId) {
      await cloudinary.uploader.destroy(req.user.avatarPublicId).catch(() => {});
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: req.file.path, avatarPublicId: req.file.filename },
      { new: true }
    );
    res.json({ avatar: user.avatar, message: 'Profile picture updated.' });
  } catch (err) { next(err); }
};

exports.removeAvatar = async (req, res, next) => {
  try {
    if (req.user.avatarPublicId && isConfigured) {
      await cloudinary.uploader.destroy(req.user.avatarPublicId).catch(() => {});
    }
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: '', avatarPublicId: '' },
      { new: true }
    );
    res.json({ avatar: '', message: 'Profile picture removed.' });
  } catch (err) { next(err); }
};
