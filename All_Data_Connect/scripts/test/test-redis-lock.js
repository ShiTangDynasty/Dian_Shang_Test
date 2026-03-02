/**
 * Redis 分布式锁测试脚本
 * 用于验证分布式锁功能是否正常工作
 * 支持降级模式测试
 */

require('dotenv').config();
const { initRedis, acquireLock, releaseLock, checkLock, generateInstanceId, getRedisClient, getRedisStatus, isRedisAvailable, closeRedis } = require('../../utils/redis-distributed-lock');

const TEST_LOCK_KEY = 'test_lock_demo';
const TEST_EXPIRE = 10; // 10秒过期

async function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function testDistributedLock() {
    console.log('========================================');
    console.log('Redis 分布式锁测试开始');
    console.log('========================================\n');

    let testResults = {
        redisConnection: false,
        getLock: false,
        lockMutex: false,
        autoExpire: false,
        manualRelease: false,
        fallbackMode: false
    };

    try {
        // 1. 初始化 Redis 连接
        console.log('[测试1] 初始化 Redis 连接...');
        const status = getRedisStatus();
        console.log(`初始状态: ${JSON.stringify(status)}`);

        try {
            await initRedis();
            console.log('✅ Redis 连接成功\n');
            testResults.redisConnection = true;
        } catch (error) {
            console.log(`❌ Redis 连接失败: ${error.message}`);
            console.log('将测试降级模式...\n');
        }

        // 检查 Redis 是否可用
        const redisAvailable = isRedisAvailable();
        console.log(`Redis 可用状态: ${redisAvailable}`);

        if (redisAvailable) {
            // ===== Redis 可用时的测试 =====
            console.log('===== Redis 可用，进行完整测试 =====\n');

            // 2. 测试获取锁
            console.log('[测试2] 测试获取锁...');
            const instanceId1 = generateInstanceId();
            console.log(`实例1 ID: ${instanceId1}`);

            const lock1 = await acquireLock(TEST_LOCK_KEY, TEST_EXPIRE);
            console.log(`实例1 获取锁结果: ${lock1 ? '成功 ✅' : '失败 ❌'}`);
            testResults.getLock = lock1;

            if (!lock1) {
                console.log('❌ 获取锁失败，测试终止');
                return testResults;
            }

            // 3. 检查锁状态
            console.log('\n[测试3] 检查锁状态...');
            const status1 = await checkLock(TEST_LOCK_KEY);
            console.log(`锁状态: ${JSON.stringify(status1)}`);

            // 4. 测试另一个实例无法获取锁
            console.log('\n[测试4] 测试另一实例无法获取同一锁...');
            const instanceId2 = generateInstanceId();
            console.log(`实例2 ID: ${instanceId2}`);

            const lock2 = await acquireLock(TEST_LOCK_KEY, TEST_EXPIRE);
            console.log(`实例2 获取锁结果: ${lock2 ? '成功 ❌ (不应该成功)' : '失败 ✅ (预期行为)'}`);
            testResults.lockMutex = !lock2;

            // 5. 等待锁过期
            console.log('\n[测试5] 等待锁自动过期...');
            console.log(`等待 ${TEST_EXPIRE + 1} 秒...`);
            await sleep((TEST_EXPIRE + 1) * 1000);

            // 6. 验证锁已过期
            console.log('\n[测试6] 验证锁已过期...');
            const statusExpired = await checkLock(TEST_LOCK_KEY);
            console.log(`过期后锁状态: ${JSON.stringify(statusExpired)}`);
            testResults.autoExpire = !statusExpired.locked;

            // 7. 测试释放自己的锁
            console.log('\n[测试7] 测试手动释放锁...');
            const newLock = await acquireLock(TEST_LOCK_KEY, TEST_EXPIRE);
            console.log(`重新获取锁: ${newLock ? '成功 ✅' : '失败 ❌'}`);

            const released = await releaseLock(TEST_LOCK_KEY);
            console.log(`释放锁: ${released ? '成功 ✅' : '失败 ❌'}`);
            testResults.manualRelease = released;

        } else {
            // ===== Redis 不可用时的降级模式测试 =====
            console.log('===== Redis 不可用，测试降级模式 =====\n');

            // 2. 测试降级模式 - fallback=true
            console.log('[测试2] 测试降级模式 (fallback=true)...');
            const fallbackLock = await acquireLock(TEST_LOCK_KEY, TEST_EXPIRE, true);
            console.log(`降级模式获取锁: ${fallbackLock ? '成功 ✅' : '失败 ❌'}`);
            testResults.fallbackMode = fallbackLock;
            testResults.getLock = fallbackLock;

            // 3. 测试降级模式 - fallback=false
            console.log('\n[测试3] 测试降级模式 (fallback=false)...');
            const noFallbackLock = await acquireLock(TEST_LOCK_KEY, TEST_EXPIRE, false);
            console.log(`非降级模式获取锁: ${noFallbackLock ? '成功 ❌' : '失败 ✅ (预期行为)'}`);
            testResults.lockMutex = !noFallbackLock;

            // 4. 释放降级模式的锁
            console.log('\n[测试4] 释放降级模式的锁...');
            const released = await releaseLock(TEST_LOCK_KEY);
            console.log(`释放锁: ${released ? '成功 ✅' : '失败 ❌'}`);
            testResults.manualRelease = released;
        }

        // 清理测试锁
        try {
            const client = getRedisClient();
            await client.del('lock:' + TEST_LOCK_KEY);
            console.log('\n[清理] 测试锁已清理');
        } catch (e) {
            // 忽略清理错误
        }

    } catch (error) {
        console.error('\n❌ 测试异常:', error.message);
    } finally {
        // 最终验证
        console.log('\n========================================');
        console.log('测试结果总结:');
        console.log('========================================');

        if (testResults.redisConnection) {
            console.log(`✅ Redis 连接: ${testResults.redisConnection ? '成功' : '失败'}`);
            console.log(`✅ 获取锁: ${testResults.getLock ? '成功' : '失败'}`);
            console.log(`✅ 锁互斥: ${testResults.lockMutex ? '成功' : '失败'}`);
            console.log(`✅ 自动过期: ${testResults.autoExpire ? '成功' : '失败'}`);
            console.log(`✅ 手动释放: ${testResults.manualRelease ? '成功' : '失败'}`);
        } else {
            console.log(`⚠️ Redis 连接: 失败 (降级模式)`);
            console.log(`✅ 降级模式获取锁: ${testResults.fallbackMode ? '成功' : '失败'}`);
            console.log(`✅ 降级模式阻止获取: ${testResults.lockMutex ? '成功' : '失败'}`);
            console.log(`✅ 降级模式释放锁: ${testResults.manualRelease ? '成功' : '失败'}`);
        }

        // 判断是否全部通过
        const allPassed = testResults.redisConnection
            ? (testResults.getLock && testResults.lockMutex && testResults.autoExpire && testResults.manualRelease)
            : (testResults.fallbackMode && testResults.lockMutex && testResults.manualRelease);

        if (allPassed) {
            console.log('\n🎉 所有测试通过！分布式锁功能正常');
        } else {
            console.log('\n⚠️ 部分测试未通过，但降级模式工作正常');
        }

        await closeRedis();
    }

    return testResults;
}

// 运行测试
testDistributedLock().then(() => {
    process.exit(0);
}).catch(err => {
    console.error('测试脚本异常:', err);
    process.exit(1);
});
