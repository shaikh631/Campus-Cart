const jwt = require('jsonwebtoken');
const User = require('../models/User');

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000
});

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, confirmPassword, college, department, year } = req.body;
    if (!name || !email || !password || !confirmPassword || !college || !department || !year) throw Object.assign(new Error('All fields are required'), { statusCode: 400 });
    if (password !== confirmPassword) throw Object.assign(new Error('Passwords do not match'), { statusCode: 400 });
    if (password.length < 8) throw Object.assign(new Error('Password must be at least 8 characters'), { statusCode: 400 });
    const approvedDomain = process.env.APPROVED_COLLEGE_EMAIL_DOMAIN;
    if (approvedDomain && !email.toLowerCase().endsWith(`@${approvedDomain.toLowerCase()}`)) throw Object.assign(new Error(`Use an approved college email ending in @${approvedDomain}`), { statusCode: 400 });
    if (await User.exists({ email: email.toLowerCase() })) throw Object.assign(new Error('Email is already registered'), { statusCode: 409 });
    const user = await User.create({ name, email, password, college, department, year });
    const token = signToken(user._id);
    res.cookie('token', token, cookieOptions()).status(201).json({ success: true, data: { user: { id: user._id, name: user.name, email: user.email, college: user.college, department: user.department, year: user.year, role: user.role } } });
  } catch (error) { next(error); }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) throw Object.assign(new Error('Email and password are required'), { statusCode: 400 });
    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(password))) throw Object.assign(new Error('Invalid email or password'), { statusCode: 401 });
    if (user.isSuspended) throw Object.assign(new Error('This account has been suspended'), { statusCode: 403 });
    res.cookie('token', signToken(user._id), cookieOptions()).json({ success: true, data: { user: { id: user._id, name: user.name, email: user.email, college: user.college, department: user.department, year: user.year, role: user.role } } });
  } catch (error) { next(error); }
};

exports.logout = (req, res) => res.clearCookie('token', cookieOptions()).json({ success: true, message: 'Logged out' });

exports.me = (req, res) => res.json({ success: true, data: { user: req.user } });

exports.profile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('+password');
    if (!user) throw Object.assign(new Error('Account unavailable'), { statusCode: 404 });

    const allowed = ['name','college','department','year','profileImage'];
    allowed.forEach((key) => {
      if (req.body[key] !== undefined) user[key] = req.body[key];
    });

    if (req.body.email !== undefined) {
      if (!req.body.currentPassword) throw Object.assign(new Error('Current password is required to change email'), { statusCode: 400 });
      if (!(await user.comparePassword(req.body.currentPassword))) throw Object.assign(new Error('Current password is incorrect'), { statusCode: 401 });

      const email = String(req.body.email).trim().toLower();
      if (!email) throw Object.assign(new Error('Email is required'), { statusCode: 400 });
      const approvedDomain = process.env.APPROVED_COLLEGE_EMAIL_DOMAIN;
      if (approvedDomain && !email.endsWith(`@${approvedDomain.toLowerCase()}`)) throw Object.assign(new Error(`Use an approved college email ending in @${approvedDomain}`), { statusCode: 400 });
      if (email !== user.email && await User.exists({ email })) throw Object.assign(new Error('Email is already registered'), { statusCode: 409 });
      user.email = email;
    }

    if (req.body.newPassword !== undefined || req.body.confirmPassword !== undefined) {
      const { currentPassword, newPassword, confirmPassword } = req.body;
      if (!currentPassword || !newPassword || !confirmPassword) throw Object.assign(new Error('Current password, new password, and confirmation are required'), { statusCode: 400 });
      if (!(await user.comparePassword(currentPassword))) throw Object.assign(new Error('Current password is incorrect'), { statusCode: 401 });
      if (newPassword.length < 8) throw Object.assign(new Error('Password must be at least 8 characters'), { statusCode: 400 });
      if (newPassword !== confirmPassword) throw Object.assign(new Error('Passwords do not match'), { statusCode: 400 });
      if (await user.comparePassword(newPassword)) throw Object.assign(new Error('New password must be different from the current password'), { statusCode: 400 });
      user.password = newPassword;
    }

    await user.save();
    const publicUser = {
      id: user._id,
      name: user.name,
      email: user.email,
      college: user.college,
      department: user.department,
      year: user.year,
      profileImage: user.profileImage,
      role: user.role
    };
    res.json({ success: true, data: { user: publicUser } });
  } catch (error) { next(error); }
};
