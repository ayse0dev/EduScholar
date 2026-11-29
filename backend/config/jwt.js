// backend/config/jwt.js
// Single source for the JWT signing secret.
// In production (NODE_ENV=production, or running on Vercel) JWT_SECRET must be provided by the environment:
// a secret that is written in the source code is public, and anyone could forge login tokens with it.
// For local development only, a throwaway fallback is used so the app still starts without a .env file.
const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

let secret = process.env.JWT_SECRET;

if (!secret) {
  if (isProduction) {
    throw new Error('JWT_SECRET is not set. Add it to the environment (e.g. Vercel > Settings > Environment Variables) before starting the server.');
  }
  secret = 'dev-only-insecure-jwt-secret';
  console.warn('[auth] JWT_SECRET is not set; using an insecure development-only secret. Set JWT_SECRET in backend/.env.');
}

module.exports = { JWT_SECRET: secret };
