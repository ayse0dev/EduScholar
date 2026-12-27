// Every limiter keeps its own per-IP counters. They used to share one map, so ordinary API traffic
// (generalLimiter runs on every /api request) used up the sign-in allowance and auth routes returned 429.
const allBuckets = [];

function createRateLimiter({ windowMs = 60000, max = 100, message = 'Too many requests from this IP, please try again later.' } = {}) {
  const ipRequestMap = new Map();
  allBuckets.push(ipRequestMap);

  return (req, res, next) => {
    const clientIp = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown-ip';
    const now = Date.now();

    const record = ipRequestMap.get(clientIp) || { count: 0, resetTime: now + windowMs };

    if (now > record.resetTime) {
      record.count = 1;
      record.resetTime = now + windowMs;
    } else {
      record.count += 1;
    }

    ipRequestMap.set(clientIp, record);

    res.setHeader('X-RateLimit-Limit', max);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, max - record.count));
    res.setHeader('X-RateLimit-Reset', Math.ceil(record.resetTime / 1000));

    if (record.count > max) {
      return res.status(429).json({
        success: false,
        message,
        retryAfterSeconds: Math.ceil((record.resetTime - now) / 1000),
      });
    }

    next();
  };
}

const sweeper = setInterval(() => {
  const now = Date.now();
  for (const ipRequestMap of allBuckets) {
    for (const [ip, record] of ipRequestMap.entries()) {
      if (now > record.resetTime) {
        ipRequestMap.delete(ip);
      }
    }
  }
}, 300000);
if (sweeper.unref) sweeper.unref();

const authLimiter = createRateLimiter({
  windowMs: 2 * 60 * 1000,
  max: 60,
  message: 'Too many authentication attempts. For your security, please wait 1 minute before trying again.',
});

// Scholar ID QR / fingerprint sign-in and passkey sign-in on the student app.
const quickLoginLimiter = createRateLimiter({
  windowMs: 2 * 60 * 1000,
  max: 30,
  message: 'Too many quick sign-in attempts. Please wait 2 minutes before trying again.',
});

const generalLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 300,
  message: 'API rate limit exceeded. Please slow down your requests.',
});

module.exports = { createRateLimiter, authLimiter, quickLoginLimiter, generalLimiter };
