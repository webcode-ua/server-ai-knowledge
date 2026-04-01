const ALLOWED_ORIGINS = new Set([
  'http://localhost:3000',
  'https://ai-knowledge-platform-three.vercel.app'
]);

const ALLOWED_METHODS = 'GET,POST,PATCH,DELETE,OPTIONS';
const DEFAULT_ALLOWED_HEADERS = 'Content-Type,Authorization,Idempotency-Key';

const corsMiddleware = (req, res, next) => {
  const origin = req.headers.origin;
  const isAllowedOrigin = origin && ALLOWED_ORIGINS.has(origin);

  if (isAllowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', ALLOWED_METHODS);

    const requestedHeaders = req.headers['access-control-request-headers'];
    if (requestedHeaders) {
      res.setHeader('Access-Control-Allow-Headers', requestedHeaders);
    } else {
      res.setHeader('Access-Control-Allow-Headers', DEFAULT_ALLOWED_HEADERS);
    }
  }

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  return next();
};

module.exports = { corsMiddleware };
