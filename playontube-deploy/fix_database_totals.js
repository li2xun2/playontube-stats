const mysql = require('mysql2/promise');

// 数据库配置
const dbConfig = {
    host: '117.72.214.35',
    port: 13306,
    user: 'root',
    password: '123456',
    database: 'playontube_stats'
};

async function fixDatabaseTotals() {
    let connection;
    
    try {
        // 连接数据库
        connection = await mysql.createConnection(dbConfig);
        console.log('数据库连接成功');
        
        // 1. 查看当前数据情况
        console.log('\n=== 1. 查看当前数据情况 ===');
        const [currentData] = await connection.execute(`
            SELECT 
                id,
                user_username,
                user_email,
                today_videos,
                today_ads,
                total_videos,
                total_ads,
                date,
                timestamp
            FROM stats 
            WHERE user_is_logged_in = 1
            ORDER BY timestamp DESC
        `);
        
        console.log('当前数据记录:');
        currentData.forEach((row, index) => {
            console.log(`${index + 1}. 用户: ${row.user_username || row.user_email}`);
            console.log(`   今日: ${row.today_videos} 视频, ${row.today_ads} 广告`);
            console.log(`   累计: ${row.total_videos} 视频, ${row.total_ads} 广告`);
            console.log(`   日期: ${row.date}`);
            console.log('');
        });
        
        // 2. 计算每个用户的正确累计值
        console.log('\n=== 2. 计算正确的累计值 ===');
        const [userTotals] = await connection.execute(`
            SELECT 
                user_username,
                user_email,
                SUM(today_videos) as correct_total_videos,
                SUM(today_ads) as correct_total_ads,
                COUNT(*) as record_count
            FROM stats 
            WHERE user_is_logged_in = 1
            GROUP BY user_username, user_email
        `);
        
        console.log('用户累计统计:');
        userTotals.forEach(user => {
            console.log(`用户: ${user.user_username || user.user_email}`);
            console.log(`正确累计: ${user.correct_total_videos} 视频, ${user.correct_total_ads} 广告`);
            console.log(`记录数: ${user.record_count}`);
            console.log('');
        });
        
        // 3. 修复每个用户的累计值
        console.log('\n=== 3. 开始修复数据 ===');
        for (const user of userTotals) {
            const username = user.user_username;
            const email = user.user_email;
            
            // 更新该用户所有记录的累计值
            const [updateResult] = await connection.execute(`
                UPDATE stats 
                SET 
                    total_videos = ?,
                    total_ads = ?
                WHERE user_is_logged_in = 1 
                AND (user_username = ? OR user_email = ?)
            `, [
                user.correct_total_videos,
                user.correct_total_ads,
                username,
                email
            ]);
            
            console.log(`修复用户 ${username || email}:`);
            console.log(`  更新记录数: ${updateResult.affectedRows}`);
            console.log(`  正确累计值: ${user.correct_total_videos} 视频, ${user.correct_total_ads} 广告`);
            console.log('');
        }
        
        // 4. 验证修复结果
        console.log('\n=== 4. 验证修复结果 ===');
        const [verifyData] = await connection.execute(`
            SELECT 
                user_username,
                user_email,
                today_videos,
                today_ads,
                total_videos,
                total_ads,
                date
            FROM stats 
            WHERE user_is_logged_in = 1
            ORDER BY timestamp DESC
        `);
        
        console.log('修复后的数据:');
        verifyData.forEach((row, index) => {
            console.log(`${index + 1}. 用户: ${row.user_username || row.user_email}`);
            console.log(`   今日: ${row.today_videos} 视频, ${row.today_ads} 广告`);
            console.log(`   累计: ${row.total_videos} 视频, ${row.total_ads} 广告`);
            console.log(`   日期: ${row.date}`);
            console.log('');
        });
        
        // 5. 计算总体统计
        console.log('\n=== 5. 总体统计 ===');
        const [overallStats] = await connection.execute(`
            SELECT 
                SUM(today_videos) as total_today_videos,
                SUM(today_ads) as total_today_ads,
                SUM(total_videos) as total_all_videos,
                SUM(total_ads) as total_all_ads
            FROM stats 
            WHERE user_is_logged_in = 1
        `);
        
        const stats = overallStats[0];
        console.log('总体统计:');
        console.log(`今日总计: ${stats.total_today_videos} 视频, ${stats.total_today_ads} 广告`);
        console.log(`累计总计: ${stats.total_all_videos} 视频, ${stats.total_all_ads} 广告`);
        
        console.log('\n✅ 数据库修复完成！');
        
    } catch (error) {
        console.error('修复数据库失败:', error);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

// 运行修复脚本
fixDatabaseTotals();
