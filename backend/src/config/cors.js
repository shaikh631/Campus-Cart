const configuredOrigins = [
  process.env.CORS_ORIGIN,
  process.env.CLIENT_URL,
  process.env.FRONTEND_URL
].flatMap((value) => value ? value.split(',') : [])
  .map((value) => value.trim())
  .filter(Boolean);

const deployedFrontendOrigin = 'https://frontend-o8874cxi0-shaikh631s-projects.vercel.app';

if (process.env.NODE_ENV === 'production' && configuredOrigins.length === 0) {
  throw new Error('Configure CORS_ORIGIN, CLIENT_URL, or FRONTEND_URL with the deployed frontend origin(s)');
}

const allowedOrigins = new Set(
  [...(configuredOrigins.length ? configuredOrigins : ['http://localhost:5173']), deployedFrontendOrigin]
    .map((value) => {
      const origin = new URL(value);
      if (!['http:', 'https:'].includes(origin.protocol)) {
        throw new Error(`Invalid web origin in CORS configuration: ${value}`);
      }
      return origin.origin;
    })
);

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) {
      return callback(null, true);
    }

    console.warn('[cors] Rejected origin', origin);
    return callback(Object.assign(new Error('Origin not allowed by CORS'), { statusCode: 403 }));
  },
  credentials: true
};

module.exports = { corsOptions };
