import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

// Only FAILED attempts are counted, so a whole class on one Wi-Fi can sign up safely.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.authRateLimitMax,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'too_many_requests' },
});
