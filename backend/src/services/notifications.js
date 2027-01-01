const Notification = require('../models/Notification');

const createNotification = async (io, notification) => {
  const record = await Notification.create(notification);
  if (io) io.to(`user:${notification.user}`).emit('notification:new', record);
  return record;
};

module.exports = { createNotification };
