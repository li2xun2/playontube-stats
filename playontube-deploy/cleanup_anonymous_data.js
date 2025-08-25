const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

// 数据库配置
const dbConfig = {
    host: '117.72.214.35',
    port: 13306,
    user: 'root',
    password: '123456',
    database: 'playontube_stats',
    charset: 'utf8mb4'
};

async function cleanupAnonymousData() {
    let connection;
    
    try {
        console.log('🧹 开始清理未登录用户的脏数据...');
        
        // 连接数据库
        connection = await mysql.createConnection(dbConfig);
        console.log('✅ 数据库连接成功');
        
        // 读取清理脚本
        const cleanupScript = fs.readFileSync(path.join(__dirname, 'cleanup_anonymous_data.sql'), 'utf8');
        
        // 分割SQL语句
        const statements = cleanupScript.split(';').filter(stmt => stmt.trim());
        
        for (let i = 0; i < statements.length; i++) {
            const statement = statements[i].trim();
            if (statement) {
                try {
                    console.log(`🔧 执行第${i + 1}条SQL语句...`);
                    const [results] = await connection.execute(statement);
                    
                    // 如果是查询语句，显示结果
                    if (statement.trim().toUpperCase().startsWith('SELECT')) {
                        console.log('📊 查询结果:', results);
                    } else if (statement.trim().toUpperCase().startsWith('DELETE')) {
                        console.log(`🗑️ 删除了 ${results.affectedRows} 条记录`);
                    }
                    
                } catch (error) {
                    console.error(`❌ 执行第${i + 1}条SQL语句失败:`, error.message);
                }
            }
        }
        
        console.log('✅ 未登录用户数据清理完成');
        
    } catch (error) {
        console.error('❌ 清理失败:', error);
    } finally {
        if (connection) {
            await connection.end();
            console.log('🔌 数据库连接已关闭');
        }
    }
}

// 执行清理
cleanupAnonymousData();
