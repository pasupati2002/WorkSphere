import dotenv from "dotenv";
import IORedis from "ioredis";

dotenv.config();

const host = process.env.REDIS_HOST;
const port = Number(process.env.REDIS_PORT);
const username = process.env.REDIS_USERNAME;
const password = process.env.REDIS_PASSWORD;

if (!host || !port || !username || !password) {
  throw new Error("Redis configuration is incomplete. Check backend .env.");
}

const redisConnection = new IORedis({
  host,
  port,
  username,
  password,
  maxRetriesPerRequest: null,
});

redisConnection.on("error", (error) => {
  console.error("Redis connection error:", error.message);
});

export default redisConnection;
