
import { Redis } from '@upstash/redis';
import { Ratelimit } from "@upstash/ratelimit";

export const redis = new Redis({
  url: process.env.KV_REST_API_URL,
  token: process.env.KV_REST_API_TOKEN,
});

// Defines a sliding-window rate limit → 100 allowed actions per rolling 1 minute, per key
// Rate limit for WRITE actions (score updates, mutations)
export const writeRateLimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(100, "1 m"),
});