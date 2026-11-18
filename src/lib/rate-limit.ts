
import "server-only";

import { createHash } from "node:crypto";
import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

const redis = Redis.fromEnv();

const ipLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, "15 m"),
  prefix: "auth:login:ip",
});

const accountLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "15 m"),
  prefix: "auth:login:account",
});

function hashEmail(email: string) {
  return createHash("sha256")
    .update(email)
    .digest("hex");
}

export async function checkLoginRateLimit(
  ip: string,
  email: string,
) {
  const [ipResult, accountResult] = await Promise.all([
    ipLimiter.limit(ip),
    accountLimiter.limit(`${ip}:${hashEmail(email)}`),
  ]);

  return {
    success: ipResult.success && accountResult.success,
    reset: Math.max(ipResult.reset, accountResult.reset),
  };
}
