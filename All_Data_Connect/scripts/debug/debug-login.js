/**
 * 登录问题诊断脚本
 * 用于测试登录流程的各个步骤
 */

require('dotenv').config();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../../config/database');

async function debugLogin() {
    console.log('🔍 开始诊断登录问题...\n');

    const testUsername = 'testuser_20260106003627';
    const testPassword = '123456';

    try {
        // 1. 测试数据库连接
        console.log('1. 测试数据库连接...');
        const testConnection = await query('SELECT 1 as test');
        console.log('✅ 数据库连接正常\n');

        // 2. 查找用户
        console.log('2. 查找用户...');
        const users = await query(
            'SELECT * FROM users WHERE username = ? OR email = ?',
            [testUsername, testUsername]
        );
        
        if (users.length === 0) {
            console.log('❌ 用户不存在');
            return;
        }
        console.log(`✅ 找到用户: ${users[0].username}`);
        console.log(`   用户ID: ${users[0].id}`);
        console.log(`   密码哈希: ${users[0].password.substring(0, 20)}...\n`);

        // 3. 验证密码
        console.log('3. 验证密码...');
        const isPasswordValid = await bcrypt.compare(testPassword, users[0].password);
        if (!isPasswordValid) {
            console.log('❌ 密码验证失败');
            return;
        }
        console.log('✅ 密码验证成功\n');

        // 4. 测试 JWT 生成
        console.log('4. 测试 JWT Token 生成...');
        const jwtSecret = process.env.JWT_SECRET || 'default_secret_key_change_in_production';
        const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d';
        
        console.log(`   JWT_SECRET: ${jwtSecret ? '已设置' : '未设置（使用默认值）'}`);
        console.log(`   JWT_EXPIRES_IN: ${jwtExpiresIn}`);
        
        const token = jwt.sign(
            { id: users[0].id, username: users[0].username },
            jwtSecret,
            { expiresIn: jwtExpiresIn }
        );
        
        console.log(`✅ Token 生成成功`);
        console.log(`   Token (前50字符): ${token.substring(0, 50)}...\n`);

        // 5. 测试 JWT 验证
        console.log('5. 测试 JWT Token 验证...');
        jwt.verify(token, jwtSecret, (err, decoded) => {
            if (err) {
                console.log(`❌ Token 验证失败: ${err.message}`);
            } else {
                console.log(`✅ Token 验证成功`);
                console.log(`   解码内容:`, decoded);
            }
        });

        // 6. 测试用户信息提取
        console.log('\n6. 测试用户信息提取...');
        const { password: _, ...userWithoutPassword } = users[0];
        console.log('✅ 用户信息提取成功');
        console.log('   用户信息:', {
            id: userWithoutPassword.id,
            username: userWithoutPassword.username,
            email: userWithoutPassword.email,
            status: userWithoutPassword.status
        });

        console.log('\n✨ 所有测试通过！登录流程应该正常工作。');
        console.log('\n如果 API 仍然返回 500 错误，请检查：');
        console.log('1. 服务器是否已重启以加载最新代码');
        console.log('2. 服务器控制台是否有错误日志');
        console.log('3. 数据库连接是否正常');

    } catch (error) {
        console.error('\n❌ 诊断过程中出现错误:');
        console.error('错误信息:', error.message);
        console.error('错误堆栈:', error.stack);
    }
}

debugLogin();



















