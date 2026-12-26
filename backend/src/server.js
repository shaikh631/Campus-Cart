require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('./app');
const Conversation = require('./models/Conversation');
const Message = require('./models/Message');

const server = http.createServer(app);
const io = require('socket.io')(server, {
  cors: { origin: process.env.CORS_ORIGIN?.split(',').map((origin) => origin.trim()) || 'http://localhost:5173', credentials: true }
});

io.use(async (socket, next) => {
  try {
    const cookieHeader = socket.handshake.headers.cookie || '';
    const cookieToken = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith('token='))?.slice(6);
    const token = socket.handshake.auth?.token || cookieToken;
    if (!token) return next(new Error('Authentication required'));
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.userId = decoded.id;
    next();
  } catch (error) { next(new Error('Invalid session')); }
});

io.on('connection', (socket) => {
  socket.on('conversation:join', async ({ conversationId }) => {
    const conversation = await Conversation.findById(conversationId);
    if (conversation?.participants.some((id) => id.toString() === socket.userId)) socket.join(conversationId);
  });
  socket.on('message:send', async ({ conversationId, content }) => {
    try {
      const conversation = await Conversation.findById(conversationId);
      if (!conversation?.participants.some((id) => id.toString() === socket.userId)) return;
      if (!content?.trim()) return;
      const message = await Message.create({ conversation: conversationId, sender: socket.userId, content: content.trim() });
      conversation.lastMessage = content.trim();
      await conversation.save();
      const populated = await message.populate('sender','name profileImage');
      io.to(conversationId).emit('message:new', populated);
    } catch (error) {
      socket.emit('message:error', 'Message could not be sent');
    }
  });
});

const port = process.env.PORT || 5000;
mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campus-cart')
  .then(() => server.listen(port, () => console.log(`Campus Cart API listening on port ${port}`)))
  .catch((error) => { console.error('MongoDB connection failed:', error.message); process.exit(1); });
