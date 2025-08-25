const mysql = require('mysql2/promise');

// 数据库配置
const dbConfig = {
    host: '117.72.214.35',
    port: 13306,
    user: 'root',
    password: '123456',
    database: 'playontube_stats'
};

async function debugDatabaseData() {
    let connection;
    
    try {
        // 连接数据库
        connection = await mysql.createConnection(dbConfig);
        console.log('数据库连接成功');
        
        // 1. 检查所有记录的数量
        console.log('\n=== 1. 检查所有记录数量 ===');
        const [totalCount] = await connection.execute('SELECT COUNT(*) as total FROM stats');
        console.log('stats表总记录数:', totalCount[0].total);
        
        // 2. 检查已登录用户的记录数量
        console.log('\n=== 2. 检查已登录用户记录数量 ===');
        const [loggedInCount] = await connection.execute(`
            SELECT COUNT(*) as total 
            FROM stats 
            WHERE user_is_logged_in = 1 AND user_username IS NOT NULL
        `);
        console.log('已登录用户记录数:', loggedInCount[0].total);
        
        // 3. 检查所有用户的today_videos和today_ads总和
        console.log('\n=== 3. 检查所有用户的today_videos和today_ads总和 ===');
        const [allStats] = await connection.execute(`
            SELECT 
                SUM(today_videos) as total_today_videos,
                SUM(today_ads) as total_today_ads
            FROM stats
        `);
        console.log('所有记录的today_videos总和:', allStats[0].total_today_videos || 0);
        console.log('所有记录的today_ads总和:', allStats[0].total_today_ads || 0);
        
        // 4. 检查已登录用户的today_videos和today_ads总和
        console.log('\n=== 4. 检查已登录用户的today_videos和today_ads总和 ===');
        const [loggedInStats] = await connection.execute(`
            SELECT 
                SUM(today_videos) as total_today_videos,
                SUM(today_ads) as total_today_ads
            FROM stats 
            WHERE user_is_logged_in = 1 AND user_username IS NOT NULL
        `);
        console.log('已登录用户的today_videos总和:', loggedInStats[0].total_today_videos || 0);
        console.log('已登录用户的today_ads总和:', loggedInStats[0].total_today_ads || 0);
        
        // 5. 检查每个用户的数据
        console.log('\n=== 5. 检查每个用户的数据 ===');
        const [userStats] = await connection.execute(`
            SELECT 
                user_username,
                user_email,
                COUNT(*) as record_count,
                SUM(today_videos) as total_today_videos,
                SUM(today_ads) as total_today_ads,
                MAX(today_videos) as max_today_videos,
                MAX(today_ads) as max_today_ads,
                MIN(date) as first_date,
                MAX(date) as last_date
            FROM stats 
            WHERE user_is_logged_in = 1 AND user_username IS NOT NULL
            GROUP BY user_username, user_email
            ORDER BY total_today_videos DESC
        `);
        
        console.log('用户数据详情:');
        userStats.forEach((user, index) => {
            console.log(`用户${index + 1}: ${user.user_username || user.user_email}`);
            console.log(`  记录数: ${user.record_count}`);
            console.log(`  today_videos总和: ${user.total_today_videos}`);
            console.log(`  today_ads总和: ${user.total_today_ads}`);
            console.log(`  最大today_videos: ${user.max_today_videos}`);
            console.log(`  最大today_ads: ${user.max_today_ads}`);
            console.log(`  日期范围: ${user.first_date} 到 ${user.last_date}`);
            console.log('');
        });
        
        // 6. 检查是否有异常大的数据
        console.log('\n=== 6. 检查异常大的数据 ===');
        const [largeData] = await connection.execute(`
            SELECT 
                id, user_username, user_email, today_videos, today_ads, date, created_at
            FROM stats 
            WHERE today_videos > 1000 OR today_ads > 1000
            ORDER BY today_videos DESC, today_ads DESC
            LIMIT 10
        `);
        
        if (largeData.length > 0) {
            console.log('发现异常大的数据:');
            largeData.forEach(row => {
                console.log(`ID: ${row.id}, 用户: ${row.user_username || row.user_email}`);
                console.log(`  today_videos: ${row.today_videos}, today_ads: ${row.today_ads}`);
                console.log(`  日期: ${row.date}, 创建时间: ${row.created_at}`);
                console.log('');
            });
        } else {
            console.log('没有发现异常大的数据');
        }
        
        // 7. 检查重复数据
        console.log('\n=== 7. 检查重复数据 ===');
        const [duplicates] = await connection.execute(`
            SELECT 
                user_username, user_email, date, COUNT(*) as count
            FROM stats 
            WHERE user_is_logged_in = 1 AND user_username IS NOT NULL
            GROUP BY user_username, user_email, date
            HAVING COUNT(*) > 1
            ORDER BY count DESC
        `);
        
        if (duplicates.length > 0) {
            console.log('发现重复数据:');
            duplicates.forEach(row => {
                console.log(`用户: ${row.user_username || row.user_email}, 日期: ${row.date}, 重复次数: ${row.count}`);
            });
        } else {
            console.log('没有发现重复数据');
        }
        
        // 8. 检查API返回的数据
        console.log('\n=== 8. 模拟API查询 ===');
        const [apiResult] = await connection.execute(`
            SELECT 
                SUM(today_videos) as total_videos,
                SUM(today_ads) as total_ads
            FROM stats 
            WHERE user_is_logged_in = 1 AND user_username IS NOT NULL
        `);
        
        console.log('API /stats/overall 返回的数据:');
        console.log('total_videos:', apiResult[0].total_videos || 0);
        console.log('total_ads:', apiResult[0].total_ads || 0);
        
        console.log('\n=== 调试完成 ===');
        console.log('如果API返回的数据与预期不符，请检查：');
        console.log('1. 是否有重复数据');
        console.log('2. 是否有异常大的数据');
        console.log('3. 前端是否正确调用了API');
        
    } catch (error) {
        console.error('调试失败:', error);
    } finally {
        if (connection) {
            await connection.end();
            console.log('\n数据库连接已关闭');
        }
    }
}

// 运行调试
debugDatabaseData();
