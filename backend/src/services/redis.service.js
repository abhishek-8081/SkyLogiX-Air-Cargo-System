const Redlock = require('redlock').default;
const redis = require('../config/redis');
const logger = require('../utils/logger');

class RedisService {
    constructor() {
        this.redis = redis;
        this.redlock = new Redlock(
            [this.redis],
            {
                driftFactor: 0.01,
                retryCount: 3,
                retryDelay: 200,
                retryJitter: 200,
            }
        );

        this.redlock.on('error', (error) => {
            logger.error('Redlock error:', error);
        });
    }

    // Cache methods
    async get(key) {
        const data = await this.redis.get(key);
        return data ? JSON.parse(data) : null;
    }

    async set(key, value, ttlSeconds = 3600) {
        await this.redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    }

    // Locking mechanism
    async acquireLock(resource, ttl = 1000) {
        try {
            return await this.redlock.acquire([`locks:${resource}`], ttl);
        } catch (error) {
            logger.error(`Redlock acquire error: ${error.message}`);
            throw new Error(`Failed to acquire lock for resource: ${resource}`);
        }
    }

    async releaseLock(lock) {
        try {
            await lock.release();
        } catch (error) {
            logger.warn(`Failed to release lock: ${error.message}`);
        }
    }
}

module.exports = new RedisService();
