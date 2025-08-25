const mysql = require('mysql2/promise');

// 数据库配置
const dbConfig = {
    host: '117.72.214.35',
    port: 13306,
    user: 'root',
    password: '123456',
    database: 'playontube_stats'
};

async function cleanupAndFixTotals() {
    let connection;
    
    try {
        // 连接数据库
        connection = await mysql.createConnection(dbConfig);
        console.log('数据库连接成功');
        
        // 1. 查看当前数据情况
        console.log('\n=== 1. 查看当前数据情况 ===');
        const [currentData] = await connection.execute(`
            SELECT 
                user_username,
                user_email,
                date,
                SUM(today_videos) as today_videos,
                SUM(today_ads) as today_ads,
                MAX(total_videos) as total_videos,
                MAX(total_ads) as total_ads,
                COUNT(*) as record_count
            FROM stats 
            WHERE user_is_logged_in = 1
            GROUP BY user_username, user_email, date
            ORDER BY user_username, date
        `);
        
        console.log('当前数据概览:');
        currentData.forEach((row, index) => {
            console.log(`${index + 1}. 用户: ${row.user_username || row.user_email}`);
            console.log(`   日期: ${row.date}`);
            console.log(`   今日: ${row.today_videos} 视频, ${row.today_ads} 广告`);
            console.log(`   累计: ${row.total_videos} 视频, ${row.total_ads} 广告`);
            console.log(`   记录数: ${row.record_count}`);
            console.log('');
        });
        
        // 2. 删除重复记录，只保留每个用户每天的最新记录
        console.log('\n=== 2. 清理重复记录 ===');
        const [deleteResult] = await connection.execute(`
            DELETE s1 FROM stats s1
            INNER JOIN stats s2 
            WHERE s1.id > s2.id 
            AND s1.user_id = s2.user_id 
            AND s1.date = s2.date
            AND s1.user_id IS NOT NULL
        `);
        
        console.log(`删除了 ${deleteResult.affectedRows} 条重复记录`);
        
        // 3. 重新计算每个用户的累计数据
        console.log('\n=== 3. 重新计算累计数据 ===');
        
        // 获取所有用户
        const [users] = await connection.execute(`
            SELECT DISTINCT user_id, user_username, user_email
            FROM stats 
            WHERE user_is_logged_in = 1 AND user_id IS NOT NULL
        `);
        
        for (const user of users) {
            console.log(`处理用户: ${user.user_username || user.user_email}`);
            
            // 获取该用户的所有记录，按日期排序
            const [userRecords] = await connection.execute(`
                SELECT id, date, today_videos, today_ads, total_videos, total_ads
                FROM stats 
                WHERE user_id = ?
                ORDER BY date, created_at
            `, [user.user_id]);
            
            let runningTotalVideos = 0;
            let runningTotalAds = 0;
            
            for (const record of userRecords) {
                // 累计到今天为止的总数
                runningTotalVideos += record.today_videos;
                runningTotalAds += record.today_ads;
                
                // 更新数据库中的累计值
                await connection.execute(`
                    UPDATE stats 
                    SET total_videos = ?, total_ads = ?
                    WHERE id = ?
                `, [runningTotalVideos, runningTotalAds, record.id]);
                
                console.log(`  日期 ${record.date}: 今日(${record.today_videos}, ${record.today_ads}) -> 累计(${runningTotalVideos}, ${runningTotalAds})`);
            }
            
            console.log(`  用户 ${user.user_username || user.user_email} 处理完成，最终累计: ${runningTotalVideos} 视频, ${runningTotalAds} 广告\n`);
        }
        
        // 4. 验证修复结果
        console.log('\n=== 4. 验证修复结果 ===');
        const [verifyData] = await connection.execute(`
            SELECT 
                user_username,
                user_email,
                SUM(today_videos) as total_today_videos,
                SUM(today_ads) as total_today_ads,
                MAX(total_videos) as max_total_videos,
                MAX(total_ads) as max_total_ads,
                COUNT(*) as record_count
            FROM stats 
            WHERE user_is_logged_in = 1
            GROUP BY user_username, user_email
        `);
        
        console.log('修复后的数据验证:');
        verifyData.forEach((row, index) => {
            console.log(`${index + 1}. 用户: ${row.user_username || row.user_email}`);
            console.log(`   今日累计: ${row.total_today_videos} 视频, ${row.total_today_ads} 广告`);
            console.log(`   数据库累计: ${row.max_total_videos} 视频, ${row.max_total_ads} 广告`);
            console.log(`   记录数: ${row.record_count}`);
            
            // 检查数据是否一致
            const videosMatch = row.total_today_videos === row.max_total_videos;
            const adsMatch = row.total_today_ads === row.max_total_ads;
            
            if (videosMatch && adsMatch) {
                console.log(`   ✅ 数据一致`);
            } else {
                console.log(`   ❌ 数据不一致！`);
            }
            console.log('');
        });
        
        // 5. 总体统计
        console.log('\n=== 5. 总体统计 ===');
        const [overallStats] = await connection.execute(`
            SELECT 
                SUM(today_videos) as total_today_videos,
                SUM(today_ads) as total_today_ads,
                SUM(total_videos) as total_all_videos,
                SUM(total_ads) as total_all_ads,
                COUNT(DISTINCT user_username) as user_count
            FROM stats 
            WHERE user_is_logged_in = 1
        `);
        
        const stats = overallStats[0];
        console.log('总体统计:');
        console.log(`用户数: ${stats.user_count}`);
        console.log(`今日总计: ${stats.total_today_videos} 视频, ${stats.total_today_ads} 广告`);
        console.log(`累计总计: ${stats.total_all_videos} 视频, ${stats.total_all_ads} 广告`);
        
        console.log('\n✅ 数据库清理和修复完成！');
        
    } catch (error) {
        console.error('清理和修复失败:', error);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

// 运行清理和修复脚本
cleanupAndFixTotals();
