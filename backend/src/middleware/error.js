const notFound = (req, res) => res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });

const errorHandler = (err, req, res, next) => {
  let status = err.statusCode || 500;
  let message = err.message || 'Server error';
  if (err.name === 'ValidationError') status = 400;
  if (err.code === 11000) { status = 409; message = 'A record with that value already exists'; }
  if (err.name === 'CastError') { status = 400; message = 'Invalid resource identifier'; }
  res.status(status).json({ success: false, message, ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }) });
};

module.exports = { notFound, errorHandler };
