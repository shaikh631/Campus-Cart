require('dotenv').config();
const requiredEnvironment = [
  'JWT_SECRET',
  ...(process.env.NODE_ENV === 'production' ? ['MONGODB_URI'] : [])
];
const missingEnvironment = requiredEnvironment.filter((name) => !process.env[name]);
if (missingEnvironment.length) {
  throw new Error(`Missing required environment variable(s): ${missingEnvironment.join(', ')}`);
}

const http = require('http');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const app = require('./app');
const Conversation = require('./models/Conversation');
const Message = require('./models/Message');
const User = require('./models/User');
const { createNotification } = require('./services/notifications');
const { corsOptions } = require('./config/cors');

const server = http.createServer(app);
const io = require('socket.io')(server, {
  cors: corsOptions,
  transports: ['websocket', 'polling'],
  pingInterval: 25000,
  pingTimeout: 20000,
  connectTimeout: 20000,
  maxHttpBufferSize: 1e6
});
const onlineUsers = new Map();

io.use(async (socket, next) => {
  try {
    const cookieHeader = socket.handshake.headers.cookie || '';
    const cookieToken = cookieHeader.split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith('token='))
      ?.slice(6);
    const handshakeToken = socket.handshake.auth?.token;
    const token = handshakeToken || (cookieToken && decodeURIComponent(cookieToken));
    if (!token) return next(new Error('Authentication required'));

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (handshakeToken && decoded.purpose !== 'socket') throw new Error('Invalid socket credentials');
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

const emitMessageStatus = (message, status, timestamp) => {
  io.to(`user:${message.sender}`).emit('message:status', {
    conversationId: message.conversation.toString(),
    messageId: message._id.toString(),
    status,
    timestamp
  });
};

const emitPresence = async (userId, online) => {
  const participants = await Conversation.distinct('participants', { participants: userId });
  participants
    .map((participant) => participant.toString())
    .filter((participant) => participant !== userId)
    .forEach((participant) => {
      io.to(`user:${participant}`).emit('presence:update', { userId, online });
    });
};

io.on('connection', (socket) => {
  const userId = socket.data.userId;
  const userRoom = `user:${userId}`;
  socket.join(userRoom);
  onlineUsers.set(userId, (onlineUsers.get(userId) || 0) + 1);
  if (onlineUsers.get(userId) === 1) {
    void emitPresence(userId, true).catch((error) => {
      console.error('[socket.io] Online presence update failed', { userId, message: error.message });
    });
  }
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
      conversation.participants.forEach((participantId) => {
        const participant = participantId.toString();
        socket.emit('presence:update', { userId: participant, online: onlineUsers.has(participant) });
      });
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
    const { conversationId, content, clientMessageId } = payload;
    const normalizedClientMessageId = typeof clientMessageId === 'string' ? clientMessageId.trim() : clientMessageId;
    try {
      if (!mongoose.isValidObjectId(conversationId)
        || socket.data.conversationId !== conversationId
        || !socket.rooms.has(conversationId)) {
        throw Object.assign(new Error('Join this conversation before sending a message'), { statusCode: 400 });
      }
      if (typeof content !== 'string' || !content.trim() || content.trim().length > 2000) {
        throw Object.assign(new Error('Messages must contain 1 to 2000 characters'), { statusCode: 400 });
      }
      if (clientMessageId !== undefined
        && (typeof normalizedClientMessageId !== 'string' || !normalizedClientMessageId || normalizedClientMessageId.length > 100)) {
        throw Object.assign(new Error('Invalid client message ID'), { statusCode: 400 });
      }

      const conversation = await Conversation.findById(conversationId);
      if (!conversation?.participants.some((id) => id.toString() === userId)) {
        throw Object.assign(new Error('Access denied'), { statusCode: 403 });
      }

      let message;
      if (clientMessageId) {
        try {
          message = await Message.findOneAndUpdate(
            { conversation: conversationId, sender: userId, clientMessageId: normalizedClientMessageId },
            { $setOnInsert: { conversation: conversationId, sender: userId, clientMessageId: normalizedClientMessageId, content: content.trim() } },
            { upsert: true, new: true, setDefaultsOnInsert: true }
          );
        } catch (error) {
          if (error.code !== 11000) throw error;
          message = await Message.findOne({ conversation: conversationId, sender: userId, clientMessageId: normalizedClientMessageId });
          if (!message) throw error;
        }
        if (message.content !== content.trim()) {
          throw Object.assign(new Error('Client message ID was already used for different content'), { statusCode: 409 });
        }
      } else {
        message = await Message.create({ conversation: conversationId, sender: userId, content: content.trim() });
      }

      conversation.lastMessage = message.content;
      await conversation.save();
      const populated = await message.populate('sender', 'name profileImage');
      io.to(conversationId).emit('message:new', populated);
      const recipient = conversation.participants.find((participant) => participant.toString() !== userId);
      if (recipient) {
        const senderName = populated.sender?.name || 'A campus member';
        void createNotification(io, {
          user: recipient,
          actor: userId,
          type: 'message',
          title: `New message from ${senderName}`,
          body: content.trim().slice(0, 200),
          link: '/messages'
        }).catch((notificationError) => {
          console.error('[socket.io] Message notification failed', {
            userId: recipient.toString(),
            message: notificationError.message
          });
        });
      }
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

  for (const status of ['delivered', 'read']) {
    socket.on(`message:${status}`, async (payload = {}, acknowledge) => {
      try {
        const { conversationId, messageId } = payload;
        if (socket.data.conversationId !== conversationId
          || !socket.rooms.has(conversationId)
          || !mongoose.isValidObjectId(messageId)) {
          throw Object.assign(new Error('Invalid message receipt'), { statusCode: 400 });
        }
        const message = await Message.findOne({
          _id: messageId,
          conversation: conversationId,
          sender: { $ne: userId }
        });
        if (!message) throw Object.assign(new Error('Message not found'), { statusCode: 404 });

        const timestamp = new Date();
        const changes = {};
        if (!message.deliveredAt) changes.deliveredAt = timestamp;
        if (status === 'read' && !message.readAt) changes.readAt = timestamp;
        if (Object.keys(changes).length) {
          await Message.updateOne({ _id: message._id }, { $set: changes });
          emitMessageStatus(message, status, timestamp);
        }
        if (typeof acknowledge === 'function') acknowledge({ success: true });
      } catch (error) {
        if (typeof acknowledge === 'function') {
          acknowledge({ success: false, message: error.statusCode ? error.message : 'Unable to update message status' });
        }
      }
    });
  }

  for (const event of ['typing:start', 'typing:stop']) {
    socket.on(event, ({ conversationId } = {}) => {
      if (socket.data.conversationId !== conversationId || !socket.rooms.has(conversationId)) return;
      socket.to(conversationId).emit('typing:update', { userId, typing: event === 'typing:start' });
    });
  }

  socket.on('disconnect', (reason) => {
    const connections = (onlineUsers.get(userId) || 1) - 1;
    if (connections > 0) onlineUsers.set(userId, connections);
    else {
      onlineUsers.delete(userId);
      void emitPresence(userId, false).catch((error) => {
        console.error('[socket.io] Offline presence update failed', { userId, message: error.message });
      });
    }
    console.info('[socket.io] Client disconnected', { socketId: socket.id, userId, reason });
  });
});

app.set('io', io);

const port = process.env.PORT || 5000;
mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/campus-cart')
  .then(() => server.listen(port, () => console.log(`Campus Cart API listening on port ${port}`)))
  .catch((error) => { console.error('MongoDB connection failed:', error.message); process.exit(1); });
