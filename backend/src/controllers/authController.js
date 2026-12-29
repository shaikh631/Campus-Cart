const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');

const cookieOptions = (remember = false) => ({
  path: '/',
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  maxAge: (remember ? 30 : 7) * 24 * 60 * 60 * 1000
});

const signToken = (id, expiresIn = process.env.JWT_EXPIRES_IN || '7d') => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn });
const hashResetToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const sendPasswordResetEmail = async (email, token) => {
  const { RESEND_API_KEY, EMAIL_FROM, FRONTEND_URL } = process.env;
  if (!RESEND_API_KEY || !EMAIL_FROM || !FRONTEND_URL) {
    throw Object.assign(new Error('Password reset email is not configured'), { statusCode: 503 });
  }

  const resetUrl = new URL(`/reset-password/${token}`, FRONTEND_URL).toString();
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: [email],
      subject: 'Reset your Campus Cart password',
      html: `<p>Use this link to reset your password. It expires in 30 minutes.</p><p><a href="${resetUrl}">Reset password</a></p>`,
      text: `Reset your Campus Cart password: ${resetUrl}\nThis link expires in 30 minutes.`
    })
  });

  if (!response.ok) throw Object.assign(new Error('Unable to send the password reset email'), { statusCode: 502 });
};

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
    const { email, password, remember } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      throw Object.assign(new Error('Email and password are required'), { statusCode: 400 });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(password))) throw Object.assign(new Error('Invalid email or password'), { statusCode: 401 });
    if (user.isSuspended) throw Object.assign(new Error('This account has been suspended'), { statusCode: 403 });
    const persistentLogin = remember === true;
    const token = signToken(user._id, persistentLogin ? '30d' : undefined);
    res.cookie('token', token, cookieOptions(persistentLogin)).json({ success: true, data: { user: { id: user._id, name: user.name, email: user.email, college: user.college, department: user.department, year: user.year, role: user.role } } });
  } catch (error) { next(error); }
};

exports.logout = (req, res) => {
  res.clearCookie('token', cookieOptions());
  res.json({ success: true, message: 'Logged out' });
};

exports.me = (req, res) => res.json({ success: true, data: { user: req.user } });

exports.socketToken = (req, res) => {
  const token = jwt.sign(
    { id: req.user._id.toString(), purpose: 'socket' },
    process.env.JWT_SECRET,
    { expiresIn: '10m' }
  );
  res.set('Cache-Control', 'no-store').json({ success: true, data: { token } });
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!email) throw Object.assign(new Error('Email is required'), { statusCode: 400 });

    const user = await User.findOne({ email });
    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      user.passwordResetTokenHash = hashResetToken(token);
      user.passwordResetExpires = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();

      try {
        await sendPasswordResetEmail(user.email, token);
      } catch (error) {
        user.passwordResetTokenHash = undefined;
        user.passwordResetExpires = undefined;
        await user.save();
        throw error;
      }
    }

    res.json({ success: true, message: 'If an account exists for that email, a reset link has been sent.' });
  } catch (error) { next(error); }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password, confirmPassword } = req.body;
    if (!token || !password || !confirmPassword) throw Object.assign(new Error('Token, password, and confirmation are required'), { statusCode: 400 });
    if (typeof password !== 'string' || password.length < 8) throw Object.assign(new Error('Password must be at least 8 characters'), { statusCode: 400 });
    if (password !== confirmPassword) throw Object.assign(new Error('Passwords do not match'), { statusCode: 400 });

    const user = await User.findOne({
      passwordResetTokenHash: hashResetToken(token),
      passwordResetExpires: { $gt: new Date() }
    });
    if (!user) throw Object.assign(new Error('This password reset link is invalid or expired'), { statusCode: 400 });

    user.password = password;
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    res.json({ success: true, message: 'Password has been reset. You can now log in.' });
  } catch (error) { next(error); }
};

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

      const email = String(req.body.email).trim().toLowerCase();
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
