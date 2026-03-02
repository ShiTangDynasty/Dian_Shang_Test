/**
 * Redis 分布式锁模块
 * 基于 Redis SETNX 命令实现分布式锁
 * 支持自动过期、续期、防死锁
 */

const Redis = require('ioredis');
const crypto = require('crypto');

// 加载环境变量
require('dotenv').config();

// Redis 配置
const redisConfig = {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    retryStrategy: (times) => {
        if (times > 3) {
            console.warn('[Redis] 连接重试次数过多，停止重试');
            return null; // 停止重试
        }
        return Math.min(times * 100, 3000);
    },
    maxRetriesPerRequest: 3,
    enableOfflineQueue: false // 离线模式不允许命令入队
};

// Redis 连接状态
let redis = null;
let redisConnected = false;
let redisInitFailed = false;

function getRedisClient() {
    if (!redis) {
        redis = new Redis(redisConfig);

        redis.on('connect', () => {
            console.log('[Redis] 连接成功');
            redisConnected = true;
            redisInitFailed = false;
        });
        redis.on('ready', () => {
            console.log('[Redis] 就绪');
            redisConnected = true;
        });
        redis.on('error', (err) => {
            console.error('[Redis] 连接错误:', err.message);
            redisConnected = false;
        });
        redis.on('close', () => {
            console.log('[Redis] 连接关闭');
            redisConnected = false;
        });
        redis.on('reconnecting', () => {
            console.log('[Redis] 正在重连...');
        });
    }
    return redis;
}

/**
 * 检查 Redis 是否可用
 */
function isRedisAvailable() {
    return redisConnected && redis && redis.status === 'ready';
}

/**
 * 获取 Redis 连接状态
 */
function getRedisStatus() {
    return {
        connected: redisConnected,
        status: redis ? redis.status : 'disconnected',
        initFailed: redisInitFailed
    };
}

// 生成唯一实例ID
function generateInstanceId() {
    return `instance_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
}

// 锁前缀
const LOCK_PREFIX = 'lock:';

// 锁持有者ID
let currentInstanceId = generateInstanceId();

/**
 * 初始化 Redis 连接
 */
async function initRedis() {
    try {
        const client = getRedisClient();
        await client.ping();
        console.log('[Redis] Redis 连接测试成功');
        redisConnected = true;
        redisInitFailed = false;
        return client;
    } catch (error) {
        console.error('[Redis] Redis 连接测试失败:', error.message);
        redisConnected = false;
        redisInitFailed = true;
        throw error;
    }
}

/**
 * 尝试获取分布式锁
 * @param {string} lockKey - 锁的key
 * @param {number} expireSeconds - 锁过期秒数（默认10分钟）
 * @param {boolean} fallback - 当 Redis 不可用时是否允许执行（默认 false）
 * @returns {Promise<boolean>} - 是否成功获取锁
 */
async function acquireLock(lockKey, expireSeconds = 600, fallback = false) {
    // 检查 Redis 是否可用
    if (!isRedisAvailable()) {
        if (fallback) {
            console.log(`[分布式锁] Redis 不可用，使用降级模式（允许执行）: ${lockKey}`);
            return true;
        } else {
            console.log(`[分布式锁] Redis 不可用，跳过任务: ${lockKey}`);
            return false;
        }
    }

    try {
        const client = getRedisClient();
        const fullKey = LOCK_PREFIX + lockKey;

        // 使用 SET NX EX 原子操作获取锁
        // NX: 只有key不存在时才设置
        // EX: 设置过期时间
        const result = await client.set(
            fullKey,
            currentInstanceId,
            'EX',
            expireSeconds,
            'NX'
        );

        if (result === 'OK') {
            console.log(`[分布式锁] 获取锁成功: ${lockKey}, 实例: ${currentInstanceId}`);
            return true;
        } else {
            // 检查是否是同一个实例持有锁（可能是续期）
            const holder = await client.get(fullKey);
            if (holder === currentInstanceId) {
                console.log(`[分布式锁] 续期锁: ${lockKey}`);
                // 续期
                await client.expire(fullKey, expireSeconds);
                return true;
            }
            console.log(`[分布式锁] 获取锁失败: ${lockKey}, 当前持有者: ${holder}`);
            return false;
        }
    } catch (error) {
        console.error(`[分布式锁] 获取锁异常: ${error.message}`);
        // 发生异常时，如果启用 fallback 则允许执行
        if (fallback) {
            console.log(`[分布式锁] 异常降级模式（允许执行）: ${lockKey}`);
            return true;
        }
        return false;
    }
}

/**
 * 释放分布式锁
 * @param {string} lockKey - 锁的key
 * @returns {Promise<boolean>} - 是否成功释放锁
 */
async function releaseLock(lockKey) {
    // 检查 Redis 是否可用
    if (!isRedisAvailable()) {
        console.log(`[分布式锁] Redis 不可用，跳过释放: ${lockKey}`);
        return true; // 降级模式下视为成功
    }

    try {
        const client = getRedisClient();
        const fullKey = LOCK_PREFIX + lockKey;

        // 使用 Lua 脚本确保原子性：只有持有者才能释放锁
        const script = `
            if redis.call("get", KEYS[1]) == ARGV[1] then
                return redis.call("del", KEYS[1])
            else
                return 0
            end
        `;

        const result = await client.eval(script, 1, fullKey, currentInstanceId);

        if (result === 1) {
            console.log(`[分布式锁] 释放锁成功: ${lockKey}`);
            return true;
        } else {
            console.log(`[分布式锁] 释放锁失败: ${lockKey}, 可能已被其他实例持有`);
            return false;
        }
    } catch (error) {
        console.error(`[分布式锁] 释放锁异常: ${error.message}`);
        return true; // 异常时视为成功，避免阻塞
    }
}

/**
 * 检查锁状态
 * @param {string} lockKey - 锁的key
 * @returns {Promise<{locked: boolean, holder: string, ttl: number}>}
 */
async function checkLock(lockKey) {
    // 检查 Redis 是否可用
    if (!isRedisAvailable()) {
        return { locked: false, reason: 'Redis unavailable' };
    }

    try {
        const client = getRedisClient();
        const fullKey = LOCK_PREFIX + lockKey;

        const [holder, ttl] = await Promise.all([
            client.get(fullKey),
            client.ttl(fullKey)
        ]);

        if (holder) {
            return {
                locked: true,
                holder,
                ttl: ttl > 0 ? ttl : 0
            };
        }
        return { locked: false };
    } catch (error) {
        console.error(`[分布式锁] 检查锁状态异常: ${error.message}`);
        return { locked: false, error: error.message };
    }
}

/**
 * 强制释放锁（用于管理）
 * @param {string} lockKey - 锁的key
 */
async function forceReleaseLock(lockKey) {
    if (!isRedisAvailable()) {
        console.log(`[分布式锁] Redis 不可用，跳过强制释放: ${lockKey}`);
        return;
    }

    try {
        const client = getRedisClient();
        const fullKey = LOCK_PREFIX + lockKey;
        await client.del(fullKey);
        console.log(`[分布式锁] 强制释放锁: ${lockKey}`);
    } catch (error) {
        console.error(`[分布式锁] 强制释放锁异常: ${error.message}`);
    }
}

/**
 * 分布式锁包装器
 * @param {string} lockKey - 锁的key
 * @param {number} expireSeconds - 锁过期秒数
 * @param {Function} taskFn - 要执行的任务函数
 * @param {boolean} fallback - 当 Redis 不可用时是否允许执行（默认 true）
 * @returns {Promise<boolean>} - 是否成功执行任务
 */
async function executeWithLock(lockKey, expireSeconds, taskFn, fallback = true) {
    console.log(`[分布式锁] 尝试获取锁: ${lockKey}`);

    const locked = await acquireLock(lockKey, expireSeconds, fallback);

    if (!locked) {
        console.log(`[分布式锁] 获取锁失败，跳过任务: ${lockKey}`);
        return false;
    }

    try {
        await taskFn();
        console.log(`[分布式锁] 任务执行完成: ${lockKey}`);
        return true;
    } catch (error) {
        console.error(`[分布式锁] 任务执行失败: ${lockKey}`, error);
        return false;
    } finally {
        await releaseLock(lockKey);
    }
}

/**
 * 关闭 Redis 连接
 */
async function closeRedis() {
    if (redis && redisConnected) {
        try {
            await redis.quit();
            console.log('[Redis] 连接已关闭');
        } catch (e) {
            console.log('[Redis] 关闭连接时出错:', e.message);
        }
    }
    redis = null;
    redisConnected = false;
}

module.exports = {
    initRedis,
    acquireLock,
    releaseLock,
    checkLock,
    forceReleaseLock,
    executeWithLock,
    generateInstanceId,
    closeRedis,
    getRedisClient,
    isRedisAvailable,
    getRedisStatus
};
