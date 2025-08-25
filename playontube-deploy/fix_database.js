const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

// 数据库配置
const dbConfig = {
    host: 'localhost',
    user: 'playontube',
    password: 'playontube123',
    database: 'playontube_stats',
    charset: 'utf8mb4'
};

async function fixDatabase() {
    let connection;
    
    try {
        console.log('🔧 开始修复数据库...');
        
        // 连接数据库
        connection = await mysql.createConnection(dbConfig);
        console.log('✅ 数据库连接成功');
        
        // 读取修复脚本
        const fixScript = fs.readFileSync(path.join(__dirname, 'fix_user_is_logged_in.sql'), 'utf8');
        
        // 分割SQL语句
        const statements = fixScript.split(';').filter(stmt => stmt.trim());
        
        for (let i = 0; i < statements.length; i++) {
            const statement = statements[i].trim();
            if (statement) {
                console.log(`执行SQL语句 ${i + 1}: ${statement.substring(0, 50)}...`);
                
                try {
                    const [results] = await connection.execute(statement);
                    console.log(`✅ SQL语句 ${i + 1} 执行成功`);
                    
                    // 如果是查询语句，显示结果
                    if (statement.toLowerCase().includes('select')) {
                        console.log('查询结果:', results);
                    }
                } catch (error) {
                    console.error(`❌ SQL语句 ${i + 1} 执行失败:`, error.message);
                }
            }
        }
        
        console.log('✅ 数据库修复完成');
        
    } catch (error) {
        console.error('❌ 数据库修复失败:', error);
    } finally {
        if (connection) {
            await connection.end();
            console.log('🔌 数据库连接已关闭');
        }
    }
}

// 执行修复
fixDatabase();
