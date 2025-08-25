const mysql = require('mysql2/promise');

// 数据库配置
const dbConfig = {
    host: '117.72.214.35',
    port: 13306,
    user: 'root',
    password: '123456',
    database: 'playontube_stats'
};

async function debugCurrentData() {
    let connection;
    
    try {
        // 连接数据库
        connection = await mysql.createConnection(dbConfig);
        console.log('数据库连接成功');
        
        // 查看用户 dadadad 的所有记录
        console.log('\n=== 用户 dadadad 的所有记录 ===');
        const [userRecords] = await connection.execute(`
            SELECT 
                id,
                date,
                today_videos,
                today_ads,
                total_videos,
                total_ads,
                created_at,
                user_username,
                user_email
            FROM stats 
            WHERE user_username = 'dadadad' OR user_email = 'lxx545062@gmail.com'
            ORDER BY date, created_at
        `);
        
        console.log('用户记录:');
        userRecords.forEach((record, index) => {
            console.log(`${index + 1}. ID: ${record.id}, 日期: ${record.date}`);
            console.log(`   今日: ${record.today_videos} 视频, ${record.today_ads} 广告`);
            console.log(`   累计: ${record.total_videos} 视频, ${record.total_ads} 广告`);
            console.log(`   创建时间: ${record.created_at}`);
            console.log('');
        });
        
        // 计算历史累计（按后端逻辑）
        console.log('\n=== 按后端逻辑计算历史累计 ===');
        const [historySum] = await connection.execute(`
            SELECT 
                SUM(today_videos) as historical_videos,
                SUM(today_ads) as historical_ads
            FROM stats 
            WHERE (user_username = 'dadadad' OR user_email = 'lxx545062@gmail.com') 
            AND date != 'Sun Aug 24 2025'
        `);
        
        const historicalVideos = historySum[0].historical_videos || 0;
        const historicalAds = historySum[0].historical_ads || 0;
        
        console.log('历史累计（排除今天）:', {
            historicalVideos,
            historicalAds
        });
        
        // 今天的记录
        const [todayRecords] = await connection.execute(`
            SELECT 
                today_videos,
                today_ads
            FROM stats 
            WHERE (user_username = 'dadadad' OR user_email = 'lxx545062@gmail.com') 
            AND date = 'Sun Aug 24 2025'
        `);
        
        if (todayRecords.length > 0) {
            const todayVideos = todayRecords[0].today_videos;
            const todayAds = todayRecords[0].today_ads;
            
            console.log('今天的记录:', {
                todayVideos,
                todayAds
            });
            
            console.log('按后端逻辑计算的累计:', {
                calculatedTotalVideos: historicalVideos + todayVideos,
                calculatedTotalAds: historicalAds + todayAds
            });
        }
        
        // 检查是否有异常大的数据
        console.log('\n=== 检查异常数据 ===');
        const [abnormalData] = await connection.execute(`
            SELECT 
                id,
                user_username,
                user_email,
                date,
                today_videos,
                today_ads,
                total_videos,
                total_ads
            FROM stats 
            WHERE total_videos > 10000 OR total_ads > 10000
            ORDER BY total_videos DESC, total_ads DESC
        `);
        
        if (abnormalData.length > 0) {
            console.log('发现异常大的数据:');
            abnormalData.forEach((record, index) => {
                console.log(`${index + 1}. 用户: ${record.user_username || record.user_email}`);
                console.log(`   日期: ${record.date}`);
                console.log(`   今日: ${record.today_videos} 视频, ${record.today_ads} 广告`);
                console.log(`   累计: ${record.total_videos} 视频, ${record.total_ads} 广告`);
                console.log('');
            });
        } else {
            console.log('未发现异常大的数据');
        }
        
    } catch (error) {
        console.error('调试失败:', error);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

// 运行调试脚本
debugCurrentData();
