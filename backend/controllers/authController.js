const User = require('../models/User');
const StudentProfile = require('../models/StudentProfile');
const { signToken } = require('../utils/token');

const sendAuth = (res, user, statusCode = 200) => {
  const token = signToken(user._id);
  res.status(statusCode).json({ token, user: user.toSafeObject() });
};

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, college, degree, gradYear } = req.body;
    if (!name || !email || !password || !college) {
      return res.status(400).json({ message: 'Name, email, password and college are required.' });
    }
    if (password.length < 4) {
      return res.status(400).json({ message: 'Password must be at least 4 characters.' });
    }
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(400).json({ message: 'An account with this email already exists.' });

    const user = await User.create({ name, email, password, college, degree, gradYear });
    // Create empty profile
    await StudentProfile.create({ user: user._id });
    sendAuth(res, user, 201);
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password are required.' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }
    sendAuth(res, user);
  } catch (err) {
    next(err);
  }
};

exports.getMe = async (req, res) => {
  res.json({ user: req.user.toSafeObject() });
};

exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ message: 'Both passwords are required.' });
    if (newPassword.length < 4) return res.status(400).json({ message: 'New password must be at least 4 characters.' });
    const user = await require('../models/User').findById(req.user._id);
    if (!(await user.matchPassword(currentPassword))) return res.status(401).json({ message: 'Current password is incorrect.' });
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password changed successfully.' });
  } catch (err) { next(err); }
};
