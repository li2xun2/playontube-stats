const mysql = require('mysql2/promise');

// 数据库配置
const dbConfig = {
    host: '117.72.214.35',
    port: 13306,
    user: 'root',
    password: '123456',
    database: 'playontube_stats',
    charset: 'utf8mb4'
};

async function quickFix() {
    let connection;
    
    try {
        console.log('🔧 开始快速修复...');
        
        // 连接数据库
        connection = await mysql.createConnection(dbConfig);
        console.log('✅ 数据库连接成功');
        
        // 1. 修复 user_is_logged_in 字段中的错误数据
        console.log('🔧 修复 user_is_logged_in 字段...');
        await connection.execute(`
            UPDATE stats 
            SET user_is_logged_in = 0 
            WHERE user_is_logged_in NOT IN (0, 1) OR user_is_logged_in IS NULL
        `);
        
        // 确保所有值都是正确的布尔值
        await connection.execute(`
            UPDATE stats 
            SET user_is_logged_in = CASE 
                WHEN user_is_logged_in = 1 THEN 1 
                ELSE 0 
            END
        `);
        
        console.log('✅ user_is_logged_in 字段修复完成');
        
        // 2. 验证修复结果
        const [results] = await connection.execute(`
            SELECT DISTINCT user_is_logged_in, COUNT(*) as count 
            FROM stats 
            GROUP BY user_is_logged_in
        `);
        
        console.log('📊 修复后的数据分布:', results);
        
        // 3. 检查邮件相关字段是否存在
        console.log('🔧 检查邮件相关字段...');
        const [columns] = await connection.execute(`
            SHOW COLUMNS FROM users LIKE 'notification_email'
        `);
        
        if (columns.length === 0) {
            console.log('⚠️ 需要添加邮件相关字段，请运行数据库迁移脚本');
        } else {
            console.log('✅ 邮件相关字段已存在');
        }
        
        console.log('✅ 快速修复完成');
        
    } catch (error) {
        console.error('❌ 快速修复失败:', error);
    } finally {
        if (connection) {
            await connection.end();
            console.log('🔌 数据库连接已关闭');
        }
    }
}

// 执行修复
quickFix();
