import { createClient } from 'redis';
import logger from '../utils/logger';

// Configure Redis client
const redisClient = createClient({
  url: process.env.REDIS_URL,
});


redisClient.on('connect', () => logger.info('✅ Connected to Redis!'));
redisClient.on('error', (err:any) => logger.info('❌ Redis Client Error:', err));
redisClient.on('ready', () => logger.info('🚀 Redis is ready!'));
redisClient.on('end', () => logger.info('🔌 Redis connection ended'));

// Connect to Redis
const connectRedis = async () => {
  try {
    await redisClient.connect();
  } catch (error) {
    logger.error('Failed to connect to Redis:', error);
  }
};

// Initialize connection
connectRedis();

export default redisClient; 