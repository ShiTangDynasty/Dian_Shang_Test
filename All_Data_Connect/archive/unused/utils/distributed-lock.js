/**
 * 分布式锁模块
 * 基于 MySQL 实现分布式锁，防止多实例重复执行任务
 */

const mysql = require('mysql2');
require('dotenv').config();

const lockConnection = mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'shopping_website_one'
});

/**
 * 创建锁表（如果不存在）
 */
async function initLockTable() {
    const sql = `
        CREATE TABLE IF NOT EXISTS distributed_locks (
            lock_key VARCHAR(100) PRIMARY KEY,
            lock_value VARCHAR(255) NOT NULL COMMENT '锁持有者标识',
            expires_at TIMESTAMP NOT NULL COMMENT '过期时间',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_expires (expires_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `;

    return new Promise((resolve, reject) => {
        lockConnection.query(sql, function(err) {
            if (err) reject(err);
            else resolve();
        });
    });
}

/**
 * 尝试获取锁
 * @param {string} lockKey - 锁的key
 * @param {string} lockValue - 锁持有者标识（如实例ID）
 * @param {number} expireSeconds - 锁过期秒数
 * @returns {Promise<boolean>} - 是否成功获取锁
 */
async function acquireLock(lockKey, lockValue, expireSeconds = 600) {
    const expiresAt = new Date(Date.now() + expireSeconds * 1000);

    // 方案1：使用 INSERT ... ON DUPLICATE KEY UPDATE
    // 只有当锁不存在或已过期时，才能获取新锁
    const sql = `
        INSERT INTO distributed_locks (lock_key, lock_value, expires_at)
        VALUES (?, ?, ?)
        ON DUPLICATE KEY UPDATE
            lock_value = CASE
                WHEN expires_at <= NOW() THEN VALUES(lock_value)
                ELSE lock_value
            END,
            expires_at = CASE
                WHEN expires_at <= NOW() THEN VALUES(expires_at)
                ELSE expires_at
            END
    `;

    return new Promise((resolve, reject) => {
        lockConnection.query(sql, [lockKey, lockValue, expiresAt], function(err, result) {
            if (err) {
                reject(err);
                return;
            }
            // affectedRows 为 1 表示获取了新锁
            if (result.affectedRows > 0) {
                // 再次验证是否真的获取了锁（可能是自己的锁续期）
                checkLock(lockKey).then(status => {
                    if (status.locked && status.holder === lockValue) {
                        resolve(true);
                    } else {
                        resolve(false);
                    }
                }).catch(() => resolve(false));
            } else {
                resolve(false);
            }
        });
    });
}

/**
 * 释放锁
 * @param {string} lockKey - 锁的key
 * @param {string} lockValue - 锁持有者标识
 * @returns {Promise<boolean>} - 是否成功释放锁
 */
async function releaseLock(lockKey, lockValue) {
    // 只有锁的持有者才能释放自己的锁
    const sql = `
        DELETE FROM distributed_locks
        WHERE lock_key = ? AND lock_value = ?
    `;

    return new Promise((resolve, reject) => {
        lockConnection.query(sql, [lockKey, lockValue], function(err, result) {
            if (err) reject(err);
            else resolve(result.affectedRows > 0);
        });
    });
}

/**
 * 检查锁状态
 * @param {string} lockKey - 锁的key
 * @returns {Promise<{locked: boolean, holder: string, expiresAt: Date}>}
 */
async function checkLock(lockKey) {
    const sql = `
        SELECT lock_value as holder, expires_at as expiresAt
        FROM distributed_locks
        WHERE lock_key = ? AND expires_at > NOW()
    `;

    return new Promise((resolve, reject) => {
        lockConnection.query(sql, [lockKey], function(err, results) {
            if (err) reject(err);
            else if (results.length === 0) {
                resolve({ locked: false });
            } else {
                resolve({
                    locked: true,
                    holder: results[0].holder,
                    expiresAt: results[0].expiresAt
                });
            }
        });
    });
}

/**
 * 强制释放锁（用于管理）
 * @param {string} lockKey - 锁的key
 */
async function forceReleaseLock(lockKey) {
    const sql = `DELETE FROM distributed_locks WHERE lock_key = ?`;

    return new Promise((resolve, reject) => {
        lockConnection.query(sql, [lockKey], function(err) {
            if (err) reject(err);
            else resolve();
        });
    });
}

// 生成唯一实例ID
function generateInstanceId() {
    return `instance_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// 模块导出
module.exports = {
    initLockTable,
    acquireLock,
    releaseLock,
    checkLock,
    forceReleaseLock,
    generateInstanceId
};
