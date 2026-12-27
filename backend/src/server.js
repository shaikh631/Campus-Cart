require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('./app');
const Conversation = require('./models/Conversation');
const Message = require('./models/Message');
const User = require('./models/User');
const { corsOptions } = require('./config/cors');

const server = http.createServer(app);
const io = require('socket.io')(server, {
  cors: corsOptions
});

io.use(async (socket, next) => {
  try {
    const cookieHeader = socket.handshake.headers.cookie || '';
    const cookieToken = cookieHeader.split(';').map((part) => part.trim()).find((part) => part.startsWith('token='))?.slice(6);
    const handshakeToken = socket.handshake.auth?.token;
    const token = handshakeToken || cookieToken;
    if (!token) {
      console.warn('[socket.io] Authentication rejected: missing credentials');
      return next(new Error('Authentication required'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (handshakeToken && decoded.purpose !== 'socket') {
      throw new Error('Invalid socket credentials');
    }
    const user = await User.findById(decoded.id).select('_id isSuspended');
    if (!user || user.isSuspended) throw new Error('Account unavailable');

    socket.data.userId = user._id.toString();
    next();
  } catch (error) {
    console.warn('[socket.io] Authentication rejected', { reason: error.name });
    next(new Error('Invalid or expired session'));
  }
});

io.engine.on('connection_error', (error) => {
  console.error('[socket.io] Transport connection failed', {
    code: error.code,
    message: error.message
  });
});

io.on('connection', (socket) => {
  const userId = socket.data.userId;
  console.info('[socket.io] Client connected', { socketId: socket.id, userId });

  socket.on('conversation:join', async (payload = {}, acknowledge) => {
    const { conversationId } = payload;
    try {
      if (!mongoose.isValidObjectId(conversationId)) {
        throw Object.assign(new Error('Invalid conversation'), { statusCode: 400 });
      }

      const conversation = await Conversation.findById(conversationId);
      if (!conversation) throw Object.assign(new Error('Conversation not found'), { statusCode: 404 });
      if (!conversation.participants.some((id) => id.toString() === userId)) {
        throw Object.assign(new Error('Access denied'), { statusCode: 403 });
      }

      const previousConversation = socket.data.conversationId;
      if (previousConversation && previousConversation !== conversationId) {
        await socket.leave(previousConversation);
      }
      await socket.join(conversationId);
      socket.data.conversationId = conversationId;
      console.info('[socket.io] Joined conversation', { socketId: socket.id, userId, conversationId });
      if (typeof acknowledge === 'function') acknowledge({ success: true });
    } catch (error) {
      console.error('[socket.io] Conversation join failed', {
        socketId: socket.id,
        userId,
        conversationId,
        message: error.message
      });
      const response = { success: false, message: error.statusCode ? error.message : 'Unable to join this conversation' };
      socket.emit('conversation:error', response.message);
      if (typeof acknowledge === 'function') acknowledge(response);
    }
  });

  socket.on('message:send', async (payload = {}, acknowledge) => {
    const { conversationId, content } = payload;
    try {
      if (!mongoose.isValidObjectId(conversationId) || socket.data.conversationId !== conversationId) {
        throw Object.assign(new Error('Join this conversation before sending a message'), { statusCode: 400 });
      }
      if (typeof content !== 'string' || !content.trim() || content.trim().length > 2000) {
        throw Object.assign(new Error('Messages must contain 1 to 2000 characters'), { statusCode: 400 });
      }

      const conversation = await Conversation.findById(conversationId);
      if (!conversation?.participants.some((id) => id.toString() === userId)) {
        throw Object.assign(new Error('Access denied'), { statusCode: 403 });
      }

      const message = await Message.create({ conversation: conversationId, sender: userId, content: content.trim() });
      conversation.lastMessage = content.trim();
      await conversation.save();
      const populated = await message.populate('sender', 'name profileImage');
      io.to(conversationId).emit('message:new', populated);
      if (typeof acknowledge === 'function') acknowledge({ success: true, messageId: message._id });
    } catch (error) {
      console.error('[socket.io] Message send failed', {
        socketId: socket.id,
        userId,
        conversationId,
        message: error.message
      });
      const response = { success: false, message: error.statusCode ? error.message : 'Message could not be sent' };
      socket.emit('message:error', response.message);
      if (typeof acknowledge === 'function') acknowledge(response);
    }
  });

  socket.on('disconnect', (reason) => {
    console.info('[socket.io] Client disconnected', { socketId: socket.id, userId, reason });
  });
});

const port = process.env.PORT || 5000;
mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campus-cart')
  .then(() => server.listen(port, () => console.log(`Campus Cart API listening on port ${port}`)))
  .catch((error) => { console.error('MongoDB connection failed:', error.message); process.exit(1); });
