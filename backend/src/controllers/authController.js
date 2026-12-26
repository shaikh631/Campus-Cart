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
    const allowed = ['name','college','department','year','profileImage'];
    const updates = {};
    allowed.forEach((key) => { if (req.body[key] !== undefined) updates[key] = req.body[key]; });
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ success: true, data: { user } });
  } catch (error) { next(error); }
};
