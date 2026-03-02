/**
 * Redis 连接测试脚本
 */
const Redis = require('ioredis');

console.log('=== Redis 连接诊断 ===\n');

// 配置
const config = {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379,
    retryStrategy: (times) => {
        if (times > 3) {
            console.warn('[Redis] 连接重试次数过多，停止重试');
            return null;
        }
        return Math.min(times * 100, 3000);
    },
    maxRetriesPerRequest: 3,
    connectTimeout: 10000,
};

console.log('配置信息:');
console.log(`  Host: ${config.host}`);
console.log(`  Port: ${config.port}\n`);

const redis = new Redis(config);

redis.on('connect', () => {
    console.log('✓ [connect] 事件触发 - 正在连接...');
});

redis.on('ready', () => {
    console.log('✓ [ready] 事件触发 - Redis 就绪');
    testCommands();
});

redis.on('error', (err) => {
    console.error('✗ [error] 事件触发:', err.message);
});

redis.on('close', () => {
    console.log('⚠ [close] 事件触发 - 连接关闭');
});

redis.on('reconnecting', () => {
    console.log('↻ [reconnecting] 事件触发 - 正在重连...');
});

async function testCommands() {
    try {
        console.log('\n=== 执行测试命令 ===');

        // PING
        const ping = await redis.ping();
        console.log(`PING: ${ping}`);

        // 设置和获取
        await redis.set('test:key', 'Hello Redis!');
        const value = await redis.get('test:key');
        console.log(`GET test:key: ${value}`);

        // 检查连接信息
        const info = await redis.info('server');
        console.log(`\nRedis 版本信息:\n${info.split('\n').slice(0, 5).join('\n')}`);

        console.log('\n✅ Redis 连接测试成功！');

        // 清理测试数据
        await redis.del('test:key');

        await redis.quit();
        process.exit(0);
    } catch (error) {
        console.error('\n✗ 测试命令执行失败:', error.message);
        process.exit(1);
    }
}

// 超时检测
setTimeout(() => {
    console.error('\n✗ 连接超时（10秒）');
    console.log('\n可能的原因:');
    console.log('  1. Redis 绑定地址问题（检查 bind 配置）');
    console.log('  2. 防火墙阻止了连接');
    console.log('  3. Redis 配置了密码');
    redis.quit().catch(() => {});
    process.exit(1);
}, 10000);
