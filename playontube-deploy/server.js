const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const path = require('path');
const nodemailer = require('nodemailer');
const crypto = require('crypto');

const app = express();
const PORT = 3000;

// 中间件
app.use(cors({
    origin: true, // 允许所有来源
    credentials: false, // 不发送 cookies
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept', 'User-Agent', 'Origin', 'Access-Control-Request-Method', 'Access-Control-Request-Headers'],
    optionsSuccessStatus: 200
}));
app.use(express.json());

// 静态文件服务
app.use(express.static(path.join(__dirname, 'public')));

// 主页路由
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// MySQL 数据库配置
const dbConfig = {
    host: '117.72.214.35',
    port: 13306,
    user: 'root',
    password: '123456',
    database: 'playontube_stats'
};

let db = null;

// 邮件配置
const emailConfig = {
    host: 'smtp.qq.com', // QQ邮箱SMTP服务器
    port: 587,
    secure: false, // true for 465, false for other ports
    auth: {
        user: '2046203578@qq.com', // 发件人邮箱
        pass: 'ettymvesqaptbchd' // 邮箱授权码
    }
};

// 创建邮件传输器
let transporter = null;

// 初始化邮件传输器
function initEmailTransporter() {
    try {
        transporter = nodemailer.createTransport(emailConfig);
        console.log('✅ 邮件传输器初始化成功');
        return transporter;
    } catch (error) {
        console.error('❌ 邮件传输器初始化失败:', error);
        return null;
    }
}

// 数据库连接
async function connectDatabase() {
    try {
        // 首先连接到MySQL服务器（不指定数据库）
        const connection = await mysql.createConnection({
            host: dbConfig.host,
            port: dbConfig.port,
            user: dbConfig.user,
            password: dbConfig.password
        });
        
        // 创建数据库（如果不存在）
        await connection.execute(`CREATE DATABASE IF NOT EXISTS ${dbConfig.database}`);
        console.log(`数据库 ${dbConfig.database} 创建成功或已存在`);
        
        // 关闭连接
        await connection.end();
        
        // 连接到指定数据库
        db = await mysql.createConnection(dbConfig);
        console.log('MySQL数据库连接成功');
        
        // 初始化表
        await initDatabase();
        
        // 初始化邮件传输器
        initEmailTransporter();
        
    } catch (error) {
        console.error('数据库连接失败:', error);
        process.exit(1);
    }
}

    // 初始化数据库表
    async function initDatabase() {
        // 创建用户表
        const createUserTableSQL = `
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(100) UNIQUE,
                email VARCHAR(100) UNIQUE,
                display_name VARCHAR(100),
                notification_email VARCHAR(100),
                password_hash VARCHAR(255),
                first_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_seen TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                total_sessions INT DEFAULT 0,
                total_videos INT DEFAULT 0,
                total_ads INT DEFAULT 0,
                total_session_duration BIGINT DEFAULT 0,
                is_active BOOLEAN DEFAULT TRUE,
                email_notifications_enabled BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `;
        
        // 创建统计表
        const createStatsTableSQL = `
            CREATE TABLE IF NOT EXISTS stats (
                id INT AUTO_INCREMENT PRIMARY KEY,
                user_id INT,
                total_videos INT DEFAULT 0,
                total_ads INT DEFAULT 0,
                today_videos INT DEFAULT 0,
                today_ads INT DEFAULT 0,
                date TEXT NOT NULL,
                timestamp VARCHAR(100) NOT NULL,
                user_agent TEXT,
                url TEXT,
                session_duration BIGINT DEFAULT 0,
                user_username VARCHAR(100),
                user_email VARCHAR(100),
                user_display_name VARCHAR(100),
                user_is_logged_in BOOLEAN DEFAULT FALSE,
                user_last_updated VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        `;
        
        try {
            await db.execute(createUserTableSQL);
            console.log('用户表初始化成功');
            await db.execute(createStatsTableSQL);
            console.log('统计表初始化成功');
        } catch (error) {
            console.error('创建表失败:', error);
        }
    }

// 健康检查端点
app.get('/api/health', (req, res) => {
    console.log('=== 健康检查请求 ===');
    console.log('请求时间:', new Date().toISOString());
    console.log('请求头:', req.headers);
    console.log('数据库连接状态:', db ? '已连接' : '未连接');
    
    try {
        if (!db) {
            console.log('❌ 数据库未连接');
            res.status(500).json({ 
                status: 'error', 
                message: '数据库未连接',
                timestamp: new Date().toISOString()
            });
            return;
        }
        
        console.log('✅ 健康检查通过');
        res.json({ 
            status: 'ok', 
            message: '服务器运行正常',
            timestamp: new Date().toISOString(),
            database: 'connected'
        });
    } catch (error) {
        console.error('❌ 健康检查失败:', error);
        res.status(500).json({ 
            status: 'error', 
            message: error.message,
            timestamp: new Date().toISOString()
        });
    }
});

// 密码哈希函数
function hashPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
}

// 验证密码
function verifyPassword(password, hash) {
    return hashPassword(password) === hash;
}

// 邮件发送函数
async function sendEmail(to, subject, htmlContent) {
    if (!transporter) {
        console.error('邮件传输器未初始化');
        return false;
    }
    
    try {
        const mailOptions = {
            from: `"PlayOnTube 统计系统" <${emailConfig.auth.user}>`,
            to: to,
            subject: subject,
            html: htmlContent
        };
        
        const info = await transporter.sendMail(mailOptions);
        console.log('邮件发送成功:', info.messageId);
        return true;
    } catch (error) {
        console.error('邮件发送失败:', error);
        return false;
    }
}

// 生成统计报告HTML模板
function generateStatsReportHTML(userData, statsData) {
    const today = new Date().toLocaleDateString('zh-CN');
    const currentTime = new Date().toLocaleTimeString('zh-CN');
    
    return `
    <!DOCTYPE html>
    <html lang="zh-CN">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>PlayOnTube 统计报告</title>
        <style>
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 800px;
                margin: 0 auto;
                padding: 20px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                min-height: 100vh;
            }
            .container {
                background: white;
                border-radius: 15px;
                padding: 30px;
                box-shadow: 0 10px 30px rgba(0,0,0,0.2);
                margin: 20px 0;
            }
            .header {
                text-align: center;
                margin-bottom: 30px;
                padding-bottom: 20px;
                border-bottom: 3px solid #667eea;
            }
            .header h1 {
                color: #667eea;
                margin: 0;
                font-size: 2.5em;
                font-weight: 300;
            }
            .header p {
                color: #666;
                margin: 10px 0 0 0;
                font-size: 1.1em;
            }
            .stats-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 20px;
                margin: 30px 0;
            }
            .stat-card {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                padding: 25px;
                border-radius: 12px;
                text-align: center;
                box-shadow: 0 5px 15px rgba(0,0,0,0.1);
                transition: transform 0.3s ease;
            }
            .stat-card:hover {
                transform: translateY(-5px);
            }
            .stat-number {
                font-size: 2.5em;
                font-weight: bold;
                margin-bottom: 10px;
                display: block;
            }
            .stat-label {
                font-size: 1.1em;
                opacity: 0.9;
            }
            .user-info {
                background: #f8f9fa;
                padding: 20px;
                border-radius: 10px;
                margin: 20px 0;
                border-left: 5px solid #667eea;
            }
            .user-info h3 {
                color: #667eea;
                margin: 0 0 15px 0;
            }
            .user-info p {
                margin: 8px 0;
                color: #555;
            }
            .progress-section {
                margin: 30px 0;
            }
            .progress-bar {
                background: #e9ecef;
                border-radius: 10px;
                height: 20px;
                overflow: hidden;
                margin: 10px 0;
            }
            .progress-fill {
                background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
                height: 100%;
                border-radius: 10px;
                transition: width 0.3s ease;
            }
            .footer {
                text-align: center;
                margin-top: 40px;
                padding-top: 20px;
                border-top: 2px solid #eee;
                color: #666;
            }
            .highlight {
                background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
                color: white;
                padding: 15px;
                border-radius: 10px;
                margin: 20px 0;
                text-align: center;
            }
            .achievement {
                background: linear-gradient(135deg, #00b894 0%, #00a085 100%);
                color: white;
                padding: 15px;
                border-radius: 10px;
                margin: 20px 0;
                text-align: center;
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>📊 PlayOnTube 统计报告</h1>
                <p>生成时间: ${today} ${currentTime}</p>
            </div>
            
            <div class="user-info">
                <h3>👤 用户信息</h3>
                <p><strong>用户名:</strong> ${userData.display_name || userData.username || '未知用户'}</p>
                <p><strong>邮箱:</strong> ${userData.email || '未设置'}</p>
                <p><strong>注册时间:</strong> ${new Date(userData.first_seen).toLocaleDateString('zh-CN')}</p>
                <p><strong>最后活跃:</strong> ${new Date(userData.last_seen).toLocaleDateString('zh-CN')}</p>
            </div>
            
            <div class="stats-grid">
                <div class="stat-card">
                    <span class="stat-number">${statsData.total_videos || 0}</span>
                    <div class="stat-label">总播放视频数</div>
                </div>
                <div class="stat-card">
                    <span class="stat-number">${statsData.total_ads || 0}</span>
                    <div class="stat-label">总观看广告数</div>
                </div>
                <div class="stat-card">
                    <span class="stat-number">${statsData.today_videos || 0}</span>
                    <div class="stat-label">今日播放视频数</div>
                </div>
                <div class="stat-card">
                    <span class="stat-number">${statsData.today_ads || 0}</span>
                    <div class="stat-label">今日观看广告数</div>
                </div>
            </div>
            
            <div class="progress-section">
                <h3>📈 今日进度</h3>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${Math.min((statsData.today_videos || 0) / 10 * 100, 100)}%"></div>
                </div>
                <p>今日目标: 10个视频 (${statsData.today_videos || 0}/10)</p>
            </div>
            
            ${(statsData.today_videos || 0) >= 10 ? 
                '<div class="achievement">🎉 恭喜！您已完成今日目标！</div>' : 
                '<div class="highlight">💪 继续加油，距离今日目标还有 ' + (10 - (statsData.today_videos || 0)) + ' 个视频！</div>'
            }
            
            <div class="footer">
                <p>此邮件由 PlayOnTube 统计系统自动生成</p>
                <p>如需取消订阅，请联系管理员</p>
            </div>
        </div>
    </body>
    </html>
    `;
}

// 用户管理函数
async function findOrCreateUser(userData) {
    const { username, email, display_name, notification_email } = userData;
    
    if (!username && !email) {
        return null; // 没有有效的用户标识
    }
    
    try {
        let user = null;
        
        // 首先尝试通过邮箱查找用户
        if (email) {
            const [emailRows] = await db.execute('SELECT * FROM users WHERE email = ?', [email]);
            if (emailRows.length > 0) {
                user = emailRows[0];
            }
        }
        
        // 如果通过邮箱没找到，尝试通过用户名查找
        if (!user && username) {
            const [usernameRows] = await db.execute('SELECT * FROM users WHERE username = ?', [username]);
            if (usernameRows.length > 0) {
                user = usernameRows[0];
            }
        }
        
        if (user) {
            // 更新现有用户信息 - 只更新最后访问时间和会话数，不覆盖累计数据
            const updateSQL = `
                UPDATE users SET 
                    display_name = COALESCE(?, display_name),
                    notification_email = COALESCE(?, notification_email),
                    last_seen = CURRENT_TIMESTAMP,
                    total_sessions = total_sessions + 1,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            `;
            
            await db.execute(updateSQL, [
                display_name || user.display_name,
                notification_email || user.notification_email,
                user.id
            ]);
            
            console.log('用户信息已更新:', user.username || user.email);
            return user;
        } else {
            // 创建新用户
            const insertSQL = `
                INSERT INTO users (
                    username, email, display_name, notification_email, total_sessions
                ) VALUES (?, ?, ?, ?, 1)
            `;
            
            const [result] = await db.execute(insertSQL, [
                username || null,
                email || null,
                display_name || null,
                notification_email || null
            ]);
            
            console.log('新用户已创建，ID:', result.insertId, '用户:', username || email);
            
            // 获取新创建的用户信息
            const [newUserRows] = await db.execute('SELECT * FROM users WHERE id = ?', [result.insertId]);
            return newUserRows[0];
        }
    } catch (error) {
        console.error('用户管理失败:', error);
        return null;
    }
}

// 上传统计数据
app.post('/api/stats', async (req, res) => {
    console.log('=== 收到数据上传请求 ===');
    console.log('请求时间:', new Date().toISOString());
    console.log('请求头:', req.headers);
    console.log('请求体:', JSON.stringify(req.body, null, 2));
    
    const { 
        total_videos, total_ads, today_videos, today_ads, date, timestamp, user_agent, url, session_duration,
        user_username, user_email, user_display_name, user_is_logged_in, user_last_updated
    } = req.body;
    
    // 严格验证用户登录状态，拒绝未登录用户的数据
    if (!user_is_logged_in || user_is_logged_in === false || user_is_logged_in === 0) {
        console.log('❌ 拒绝未登录用户的数据上传');
        return res.status(403).json({ 
            error: '未登录用户不允许上传统计数据',
            message: '请先登录后再使用此功能'
        });
    }
    
    // 验证用户信息是否完整
    if (!user_username && !user_email) {
        console.log('❌ 拒绝无效用户信息的数据上传');
        return res.status(400).json({ 
            error: '用户信息不完整',
            message: '缺少用户名或邮箱信息'
        });
    }
    
    try {
        console.log('=== 开始处理数据 ===');
        console.log('用户信息:', {
            username: user_username,
            email: user_email,
            display_name: user_display_name,
            is_logged_in: user_is_logged_in
        });
        console.log('统计数据:', {
            total_videos,
            total_ads,
            today_videos,
            today_ads,
            date,
            session_duration
        });
        
        let userId = null;
        
        // 如果用户已登录，处理用户信息
        if (user_is_logged_in && (user_username || user_email)) {
            console.log('用户已登录，处理用户信息...');
            const user = await findOrCreateUser({
                username: user_username,
                email: user_email,
                display_name: user_display_name
            });
            
            if (user) {
                userId = user.id;
                console.log('用户处理成功，用户ID:', userId);
            } else {
                console.log('用户处理失败');
            }
        } else {
            console.log('用户未登录或信息不完整，跳过用户处理');
        }
        
        // 计算真正的历史总累计
        let actualTotalVideos = total_videos;
        let actualTotalAds = total_ads;
        
        if (userId) {
            console.log('使用前端提供的累计数据...');
            
            // 检查是否已存在该用户今天的记录
            const [existingTodayRows] = await db.execute(`
                SELECT id, total_videos, total_ads, today_videos, today_ads
                FROM stats 
                WHERE user_id = ? AND date = ?
                ORDER BY created_at DESC LIMIT 1
            `, [userId, date]);
            
            if (existingTodayRows.length > 0) {
                // 如果今天已有记录，使用前端提供的累计数据，只更新今日数据
                const existingRecord = existingTodayRows[0];
                console.log('找到今天的现有记录:', {
                    id: existingRecord.id,
                    existing_total_videos: existingRecord.total_videos,
                    existing_total_ads: existingRecord.total_ads,
                    existing_today_videos: existingRecord.today_videos,
                    existing_today_ads: existingRecord.today_ads
                });
                
                // 使用前端提供的累计数据
                actualTotalVideos = total_videos;
                actualTotalAds = total_ads;
                
                console.log('使用前端提供的累计数据:', {
                    actualTotalVideos,
                    actualTotalAds,
                    new_today_videos: today_videos,
                    new_today_ads: today_ads
                });
            } else {
                // 如果今天没有记录，直接使用前端提供的累计数据
                actualTotalVideos = total_videos;
                actualTotalAds = total_ads;
                
                console.log('新记录使用前端提供的累计数据:', { 
                    user: user_username || user_email, 
                    frontendTotalVideos: total_videos, 
                    frontendTotalAds: total_ads, 
                    todayVideos: today_videos, 
                    todayAds: today_ads,
                    actualTotalVideos,
                    actualTotalAds
                });
            }
        } else {
            console.log('无用户ID，使用前端提供的累计数据');
        }
        
        // 检查是否已存在该用户今天的记录
        let existingRecord = null;
        if (userId && date) {
            console.log('检查是否存在今天的记录...');
            const [existingRows] = await db.execute(
                'SELECT * FROM stats WHERE user_id = ? AND date = ? ORDER BY created_at DESC LIMIT 1',
                [userId, date]
            );
            if (existingRows.length > 0) {
                existingRecord = existingRows[0];
                console.log('找到现有记录，ID:', existingRecord.id);
            } else {
                console.log('未找到现有记录，将创建新记录');
            }
        } else {
            console.log('无法检查现有记录（缺少用户ID或日期）');
        }
        
        if (existingRecord) {
            console.log('=== 更新现有记录 ===');
            // 更新现有记录
            const updateSQL = `
                UPDATE stats SET 
                    total_videos = ?,
                    total_ads = ?,
                    today_videos = ?,
                    today_ads = ?,
                    timestamp = ?,
                    user_agent = ?,
                    url = ?,
                    session_duration = session_duration + ?,
                    user_username = ?,
                    user_email = ?,
                    user_display_name = ?,
                    user_is_logged_in = ?,
                    user_last_updated = ?
                WHERE id = ?
            `;
            
            const updateParams = [
                actualTotalVideos, actualTotalAds, today_videos, today_ads, timestamp, user_agent, url, session_duration || 0,
                user_username, user_email, user_display_name, user_is_logged_in, user_last_updated,
                existingRecord.id
            ];
            
            console.log('执行更新SQL:', updateSQL);
            console.log('更新参数:', updateParams);
            
            await db.execute(updateSQL, updateParams);
            
            console.log('✅ 数据更新成功，ID:', existingRecord.id, '用户ID:', userId, '用户:', user_username || user_email || '未登录', '总累计:', { videos: actualTotalVideos, ads: actualTotalAds });
            res.json({ success: true, id: existingRecord.id, user_id: userId, updated: true });
        } else {
            console.log('=== 插入新记录 ===');
            // 插入新记录
            const insertSQL = `
                INSERT INTO stats (
                    user_id, total_videos, total_ads, today_videos, today_ads, date, timestamp, user_agent, url, session_duration,
                    user_username, user_email, user_display_name, user_is_logged_in, user_last_updated
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `;
            
            const insertParams = [
                userId,
                actualTotalVideos, actualTotalAds, today_videos, today_ads, date, timestamp, user_agent, url, session_duration || 0,
                user_username, user_email, user_display_name, user_is_logged_in, user_last_updated
            ];
            
            console.log('执行插入SQL:', insertSQL);
            console.log('插入参数:', insertParams);
            
            const [result] = await db.execute(insertSQL, insertParams);
            
            console.log('✅ 数据保存成功，ID:', result.insertId, '用户ID:', userId, '用户:', user_username || user_email || '未登录', '总累计:', { videos: actualTotalVideos, ads: actualTotalAds }, '会话时长:', session_duration || 0, 'ms');
            res.json({ success: true, id: result.insertId, user_id: userId, updated: false });
        }
        
        console.log('=== 数据上传请求处理完成 ===');
    } catch (error) {
        console.error('❌ 插入数据失败:', error);
        console.error('错误堆栈:', error.stack);
        console.error('错误详情:', {
            message: error.message,
            code: error.code,
            errno: error.errno,
            sqlState: error.sqlState,
            sqlMessage: error.sqlMessage
        });
        res.status(500).json({ 
            error: '数据保存失败',
            details: error.message,
            code: error.code
        });
    }
});

// 批量上传统计数据
app.post('/api/stats/batch', async (req, res) => {
    const statsArray = req.body;
    
    if (!Array.isArray(statsArray)) {
        return res.status(400).json({ error: '数据格式错误' });
    }
    
    // 验证批量数据中的用户登录状态
    for (let i = 0; i < statsArray.length; i++) {
        const stat = statsArray[i];
        const { user_is_logged_in, user_username, user_email } = stat;
        
        // 拒绝未登录用户的数据
        if (!user_is_logged_in || user_is_logged_in === false || user_is_logged_in === 0) {
            console.log(`❌ 拒绝批量数据中第${i + 1}条未登录用户的数据`);
            return res.status(403).json({ 
                error: '批量数据包含未登录用户的数据',
                message: '所有数据必须来自已登录用户'
            });
        }
        
        // 验证用户信息是否完整
        if (!user_username && !user_email) {
            console.log(`❌ 拒绝批量数据中第${i + 1}条无效用户信息的数据`);
            return res.status(400).json({ 
                error: '批量数据包含无效用户信息',
                message: '所有数据必须包含有效的用户名或邮箱'
            });
        }
    }
    
    const insertSQL = `
        INSERT INTO stats (
            user_id, total_videos, total_ads, today_videos, today_ads, date, timestamp, user_agent, url, session_duration,
            user_username, user_email, user_display_name, user_is_logged_in, user_last_updated
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    
    let successCount = 0;
    let errorCount = 0;
    
    try {
        for (let i = 0; i < statsArray.length; i++) {
            const stat = statsArray[i];
            const { 
                total_videos, total_ads, today_videos, today_ads, date, timestamp, user_agent, url, session_duration,
                user_username, user_email, user_display_name, user_is_logged_in, user_last_updated
            } = stat;
            
            try {
                let userId = null;
                
                // 如果用户已登录，处理用户信息
                if (user_is_logged_in && (user_username || user_email)) {
                    const user = await findOrCreateUser({
                        username: user_username,
                        email: user_email,
                        display_name: user_display_name
                    });
                    
                    if (user) {
                        userId = user.id;
                    }
                }
                
                // 计算真正的历史总累计
                let actualTotalVideos = total_videos;
                let actualTotalAds = total_ads;
                
                if (userId) {
                    // 检查是否已存在该用户今天的记录
                    const [existingTodayRows] = await db.execute(`
                        SELECT id, total_videos, total_ads, today_videos, today_ads
                        FROM stats 
                        WHERE user_id = ? AND date = ?
                        ORDER BY created_at DESC LIMIT 1
                    `, [userId, date]);
                    
                    if (existingTodayRows.length > 0) {
                        // 如果今天已有记录，使用前端提供的累计数据
                        const existingRecord = existingTodayRows[0];
                        actualTotalVideos = total_videos;
                        actualTotalAds = total_ads;
                    } else {
                        // 如果今天没有记录，直接使用前端提供的累计数据
                        actualTotalVideos = total_videos;
                        actualTotalAds = total_ads;
                    }
                }
                
                await db.execute(insertSQL, [
                    userId,
                    actualTotalVideos, actualTotalAds, today_videos, today_ads, date, timestamp, user_agent, url, session_duration || 0,
                    user_username, user_email, user_display_name, user_is_logged_in, user_last_updated
                ]);
                successCount++;
            } catch (error) {
                console.error(`批量插入第${i + 1}条数据失败:`, error);
                errorCount++;
            }
        }
        
        res.json({ 
            success: true, 
            total: statsArray.length,
            successCount, 
            errorCount 
        });
    } catch (error) {
        console.error('批量插入失败:', error);
        res.status(500).json({ error: '批量数据保存失败' });
    }
});

// 获取统计数据
app.get('/api/stats', async (req, res) => {
    const { date, start_date, end_date, limit } = req.query;
    
    // 确保limit是有效的数字
    let limitValue = 100; // 默认值
    if (limit !== undefined && limit !== null && limit !== '') {
        const parsedLimit = parseInt(limit);
        if (!isNaN(parsedLimit) && parsedLimit > 0) {
            limitValue = parsedLimit;
        }
    }
    
    let sql = 'SELECT * FROM stats';
    let params = [];
    let whereConditions = [];
    
    // 支持日期范围查询
    if (start_date && end_date) {
        const startDate = new Date(start_date).toDateString();
        const endDate = new Date(end_date).toDateString();
        whereConditions.push('(date >= ? AND date <= ?)');
        params.push(startDate, endDate);
    } else if (date) {
        // 支持单个日期查询（向后兼容）
        whereConditions.push('date = ?');
        params.push(date);
    }
    
    if (whereConditions.length > 0) {
        sql += ' WHERE ' + whereConditions.join(' AND ');
    }
    
    sql += ' ORDER BY created_at DESC LIMIT ' + limitValue;
    
    try {
        const [rows] = await db.execute(sql, params);
        console.log('详细数据查询结果:', { count: rows.length, sample: rows.slice(0, 2), dateRange: { start_date, end_date } });
        res.json({ data: rows, count: rows.length });
    } catch (error) {
        console.error('查询数据失败:', error);
        res.status(500).json({ error: '查询失败' });
    }
});

// 获取今日统计汇总
app.get('/api/stats/today', async (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    const todayFormatted = new Date().toDateString();
    
    console.log('今日统计查询日期:', { today, todayFormatted });
    
    const sql = `
        SELECT 
            SUM(today_videos) as total_today_videos,
            SUM(today_ads) as total_today_ads,
            COUNT(*) as sessions,
            MAX(timestamp) as last_activity
        FROM stats 
        WHERE date = ? OR date = ?
    `;
    
    try {
        const [rows] = await db.execute(sql, [today, todayFormatted]);
        const row = rows[0];
        
        console.log('今日统计查询结果:', row);
        
        res.json({
            date: today,
            total_today_videos: row.total_today_videos || 0,
            total_today_ads: row.total_today_ads || 0,
            sessions: row.sessions || 0,
            last_activity: row.last_activity
        });
    } catch (error) {
        console.error('查询今日统计失败:', error);
        res.status(500).json({ error: '查询失败' });
    }
});

// 获取历史统计汇总
app.get('/api/stats/summary', async (req, res) => {
    const sql = `
        SELECT 
            date,
            SUM(today_videos) as daily_videos,
            SUM(today_ads) as daily_ads,
            COUNT(*) as sessions
        FROM stats 
        GROUP BY date 
        ORDER BY date DESC 
        LIMIT 30
    `;
    
    try {
        const [rows] = await db.execute(sql);
        res.json({ data: rows });
    } catch (error) {
        console.error('查询历史统计失败:', error);
        res.status(500).json({ error: '查询失败' });
    }
});

// 获取总体统计数据（所有记录的 today_videos 和 today_ads 累加）
app.get('/api/stats/overall', async (req, res) => {
    try {
        // 获取今天的日期
        const today = new Date().toISOString().split('T')[0];
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
        
        // 计算总数据：所有用户的最大 total_videos 和 total_ads 累加
        const [totalStats] = await db.execute(`
            SELECT 
                SUM(max_total_videos) as total_videos,
                SUM(max_total_ads) as total_ads
            FROM (
                SELECT 
                    user_username,
                    MAX(total_videos) as max_total_videos,
                    MAX(total_ads) as max_total_ads
                FROM stats 
                WHERE user_is_logged_in = 1 AND user_username IS NOT NULL
                GROUP BY user_username
            ) as user_max_stats
        `);
        
        // 获取今天的增量数据
        const [todayStats] = await db.execute(`
            SELECT 
                SUM(today_videos) as today_videos,
                SUM(today_ads) as today_ads
            FROM stats 
            WHERE user_is_logged_in = 1 AND user_username IS NOT NULL AND date = ?
        `, [today]);
        
        // 获取昨天的增量数据
        const [yesterdayStats] = await db.execute(`
            SELECT 
                SUM(today_videos) as yesterday_videos,
                SUM(today_ads) as yesterday_ads
            FROM stats 
            WHERE user_is_logged_in = 1 AND user_username IS NOT NULL AND date = ?
        `, [yesterday]);
        
        // 获取用户数量
        const [userCount] = await db.execute(`
            SELECT COUNT(DISTINCT user_username) as user_count
            FROM stats 
            WHERE user_is_logged_in = 1 AND user_username IS NOT NULL
        `);
        
        const totalVideos = totalStats[0]?.total_videos || 0;
        const totalAds = totalStats[0]?.total_ads || 0;
        const todayVideosIncrement = todayStats[0]?.today_videos || 0;
        const todayAdsIncrement = todayStats[0]?.today_ads || 0;
        
        res.json({
            total_videos: totalVideos,
            total_ads: totalAds,
            today_videos_increment: todayVideosIncrement,
            today_ads_increment: todayAdsIncrement,
            user_count: userCount[0]?.user_count || 0
        });
    } catch (error) {
        console.error('查询总体统计失败:', error);
        res.status(500).json({ error: '查询失败' });
    }
});

// 获取用户统计信息
app.get('/api/stats/users', async (req, res) => {
    const { start_date, end_date } = req.query;
    
    // 如果没有提供日期范围，默认查询今天
    let dateCondition = '';
    let dateParams = [];
    
    if (start_date && end_date) {
        // 转换前端日期格式为数据库格式
        const startDate = new Date(start_date).toDateString();
        const endDate = new Date(end_date).toDateString();
        
        dateCondition = `AND (date >= ? AND date <= ?)`;
        dateParams = [startDate, endDate];
        
        console.log('查询日期范围:', { start_date, end_date, startDate, endDate });
    } else {
        // 默认查询今天
        const today = new Date().toISOString().split('T')[0];
        const todayFormatted = new Date().toDateString();
        
        dateCondition = `AND (date = ? OR date = ?)`;
        dateParams = [today, todayFormatted];
        
        console.log('查询今日日期:', { today, todayFormatted });
    }
    
    const sql = `
        SELECT 
            user_username,
            user_email,
            user_display_name,
            user_is_logged_in,
            COUNT(*) as total_sessions,
            MAX(total_videos) as total_videos,
            MAX(total_ads) as total_ads,
            SUM(today_videos) as today_videos,
            SUM(today_ads) as today_ads,
            MAX(timestamp) as last_activity
        FROM stats 
        WHERE user_is_logged_in = 1 ${dateCondition}
        GROUP BY user_username, user_email, user_display_name
        ORDER BY MAX(total_videos) DESC
    `;
    
    try {
        const [rows] = await db.execute(sql, dateParams);
        console.log('用户统计查询结果:', rows);
        res.json({ data: rows });
    } catch (error) {
        console.error('查询用户统计失败:', error);
        res.status(500).json({ error: '查询失败' });
    }
});

// 获取所有用户列表
app.get('/api/users', async (req, res) => {
    const sql = `
        SELECT 
            id, username, email, display_name, notification_email,
            first_seen, last_seen, total_sessions,
            total_videos, total_ads, total_session_duration,
            is_active, email_notifications_enabled, created_at, updated_at
        FROM users 
        ORDER BY last_seen DESC
    `;
    
    try {
        const [rows] = await db.execute(sql);
        res.json({ 
            success: true,
            data: rows,
            count: rows.length
        });
    } catch (error) {
        console.error('查询用户列表失败:', error);
        res.status(500).json({ error: '查询失败' });
    }
});

// 获取特定用户信息
app.get('/api/users/:id', async (req, res) => {
    const { id } = req.params;
    
    const sql = `
        SELECT 
            id, username, email, display_name, notification_email,
            first_seen, last_seen, total_sessions,
            total_videos, total_ads, total_session_duration,
            is_active, email_notifications_enabled, created_at, updated_at
        FROM users 
        WHERE id = ?
    `;
    
    try {
        const [rows] = await db.execute(sql, [id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: '用户不存在' });
        }
        
        res.json({ 
            success: true,
            data: rows[0]
        });
    } catch (error) {
        console.error('查询用户信息失败:', error);
        res.status(500).json({ error: '查询失败' });
    }
});

// 通过邮箱或用户名查找用户
app.get('/api/users/find/:identifier', async (req, res) => {
    const { identifier } = req.params;
    
    const sql = `
        SELECT 
            id, username, email, display_name, notification_email,
            first_seen, last_seen, total_sessions,
            total_videos, total_ads, total_session_duration,
            is_active, email_notifications_enabled, created_at, updated_at
        FROM users 
        WHERE username = ? OR email = ?
    `;
    
    try {
        const [rows] = await db.execute(sql, [identifier, identifier]);
        if (rows.length === 0) {
            return res.status(404).json({ error: '用户不存在' });
        }
        
        res.json({ 
            success: true,
            data: rows[0]
        });
    } catch (error) {
        console.error('查找用户失败:', error);
        res.status(500).json({ error: '查询失败' });
    }
});



// 修改密码
app.post('/api/users/change-password', async (req, res) => {
    const { user_id, old_password, new_password } = req.body;
    
    if (!user_id || !old_password || !new_password) {
        return res.status(400).json({ error: '请填写所有必填字段' });
    }
    
    if (new_password.length < 6) {
        return res.status(400).json({ error: '新密码长度至少6位' });
    }
    
    try {
        // 获取用户信息
        const [userRows] = await db.execute(`
            SELECT password_hash FROM users WHERE id = ?
        `, [user_id]);
        
        if (userRows.length === 0) {
            return res.status(404).json({ error: '用户不存在' });
        }
        
        const user = userRows[0];
        
        // 验证旧密码
        if (!verifyPassword(old_password, user.password_hash)) {
            return res.status(401).json({ error: '旧密码错误' });
        }
        
        // 更新密码
        const newPasswordHash = hashPassword(new_password);
        await db.execute('UPDATE users SET password_hash = ? WHERE id = ?', [newPasswordHash, user_id]);
        
        res.json({ 
            success: true,
            message: '密码修改成功'
        });
        
    } catch (error) {
        console.error('修改密码失败:', error);
        res.status(500).json({ error: '修改失败' });
    }
});

// 用户登录
app.post('/api/users/login', async (req, res) => {
    const { identifier, password } = req.body;
    
    if (!identifier || !password) {
        return res.status(400).json({ error: '请填写邮箱和密码' });
    }
    
    try {
        // 查找用户（主要使用邮箱查找）
        const [rows] = await db.execute(`
            SELECT 
                id, username, email, display_name, notification_email,
                password_hash, first_seen, last_seen, total_sessions,
                total_videos, total_ads, total_session_duration,
                is_active, email_notifications_enabled, created_at, updated_at
            FROM users 
            WHERE email = ? OR username = ?
        `, [identifier, identifier]);
        
        if (rows.length === 0) {
            return res.status(401).json({ error: '邮箱不存在，请先使用油猴脚本播放视频以创建账户' });
        }
        
        const user = rows[0];
        
        // 如果用户没有设置密码，使用默认密码123456
        if (!user.password_hash) {
            const defaultPasswordHash = hashPassword('123456');
            await db.execute('UPDATE users SET password_hash = ? WHERE id = ?', [defaultPasswordHash, user.id]);
            user.password_hash = defaultPasswordHash;
        }
        
        // 验证密码
        if (!verifyPassword(password, user.password_hash)) {
            return res.status(401).json({ error: '密码错误，默认密码为：123456' });
        }
        
        // 更新最后访问时间
        await db.execute('UPDATE users SET last_seen = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);
        
        // 移除密码哈希，返回用户信息
        delete user.password_hash;
        
        res.json({ 
            success: true,
            message: '登录成功',
            data: user
        });
        
    } catch (error) {
        console.error('用户登录失败:', error);
        res.status(500).json({ error: '登录失败' });
    }
});

// 清理重复数据
app.post('/api/stats/cleanup', async (req, res) => {
    try {
        // 删除重复的统计记录，保留每个用户每天的最新记录
        const cleanupSQL = `
            DELETE s1 FROM stats s1
            INNER JOIN stats s2 
            WHERE s1.id > s2.id 
            AND s1.user_id = s2.user_id 
            AND s1.date = s2.date
            AND s1.user_id IS NOT NULL
        `;
        
        const [result] = await db.execute(cleanupSQL);
        
        console.log('清理重复数据完成，删除了', result.affectedRows, '条重复记录');
        
        res.json({ 
            success: true, 
            deleted_count: result.affectedRows,
            message: `成功清理了 ${result.affectedRows} 条重复记录`
        });
    } catch (error) {
        console.error('清理重复数据失败:', error);
        res.status(500).json({ error: '清理失败' });
    }
});

// 修复历史累计数据
app.post('/api/stats/fix-totals', async (req, res) => {
    try {
        // 获取所有用户的所有记录，按用户和日期分组
        const [allRecords] = await db.execute(`
            SELECT 
                user_id, user_username, user_email, user_display_name,
                date, today_videos, today_ads, id
            FROM stats 
            WHERE user_id IS NOT NULL
            ORDER BY user_id, date, created_at
        `);
        
        let fixedCount = 0;
        const userTotals = new Map(); // 存储每个用户的历史累计
        
        for (const record of allRecords) {
            const userId = record.user_id;
            const date = record.date;
            
            if (!userTotals.has(userId)) {
                userTotals.set(userId, { videos: 0, ads: 0 });
            }
            
            const userTotal = userTotals.get(userId);
            
            // 计算到当前记录为止的历史累计
            const historicalVideos = userTotal.videos;
            const historicalAds = userTotal.ads;
            
            // 更新总累计 = 历史累计 + 今天的累计
            const actualTotalVideos = historicalVideos + record.today_videos;
            const actualTotalAds = historicalAds + record.today_ads;
            
            // 更新数据库中的总累计
            await db.execute(`
                UPDATE stats 
                SET total_videos = ?, total_ads = ?
                WHERE id = ?
            `, [actualTotalVideos, actualTotalAds, record.id]);
            
            // 更新用户累计（为下一条记录准备）
            userTotal.videos += record.today_videos;
            userTotal.ads += record.today_ads;
            
            fixedCount++;
        }
        
        console.log('修复历史累计数据完成，修复了', fixedCount, '条记录');
        
        res.json({ 
            success: true, 
            fixed_count: fixedCount,
            message: `成功修复了 ${fixedCount} 条记录的历史累计数据`
        });
    } catch (error) {
        console.error('修复历史累计数据失败:', error);
        res.status(500).json({ error: '修复失败' });
    }
});

// 获取特定用户的统计信息
app.get('/api/stats/user/:username', async (req, res) => {
    const { username } = req.params;
    const { start_date, end_date } = req.query;
    
    let sql = `
        SELECT 
            date,
            SUM(today_videos) as daily_videos,
            SUM(today_ads) as daily_ads,
            COUNT(*) as sessions,
            MAX(timestamp) as last_activity
        FROM stats 
        WHERE (user_username = ? OR user_email = ?) AND user_is_logged_in = 1
    `;
    
    const params = [username, username];
    
    // 如果提供了日期范围，添加日期过滤条件
    if (start_date && end_date) {
        // 将ISO日期格式转换为JavaScript Date格式进行比较
        const startDate = new Date(start_date);
        const endDate = new Date(end_date);
        
        // 生成日期范围的所有可能格式
        const startDateStr = startDate.toDateString();
        const endDateStr = endDate.toDateString();
        
        // 使用简单的字符串比较，因为数据库中的日期格式是固定的
        sql += ` AND date BETWEEN ? AND ?`;
        params.push(startDateStr, endDateStr);
    }
    
    sql += `
        GROUP BY date 
        ORDER BY date DESC
    `;
    
    // 如果没有日期范围，限制返回最近30天的数据
    if (!start_date || !end_date) {
        sql += ` LIMIT 30`;
    }
    
    try {
        const [rows] = await db.execute(sql, params);
        
        // 计算查询期间的总数（基于返回的数据）
        const queryPeriodVideos = rows.reduce((sum, row) => sum + row.daily_videos, 0);
        const queryPeriodAds = rows.reduce((sum, row) => sum + row.daily_ads, 0);
        const totalSessions = rows.reduce((sum, row) => sum + row.sessions, 0);
        
        res.json({ 
            username: username,
            start_date: start_date || null,
            end_date: end_date || null,
            data: rows,
            total_sessions: totalSessions,
            total_videos: queryPeriodVideos,  // 只显示查询期间的总数
            total_ads: queryPeriodAds,        // 只显示查询期间的总数
            query_period_total_videos: queryPeriodVideos,  // 明确标识这是查询期间的总数
            query_period_total_ads: queryPeriodAds         // 明确标识这是查询期间的总数
        });
    } catch (error) {
        console.error('查询用户统计失败:', error);
        res.status(500).json({ error: '查询失败' });
    }
});

// 获取用户的真正历史累计数据
app.get('/api/stats/user/:username/all-time', async (req, res) => {
    const { username } = req.params;
    
    try {
        // 获取用户的所有历史数据
        const [allTimeData] = await db.execute(`
            SELECT 
                SUM(today_videos) as all_time_videos,
                SUM(today_ads) as all_time_ads,
                COUNT(*) as total_sessions,
                MIN(date) as first_date,
                MAX(date) as last_date,
                MAX(timestamp) as last_activity
            FROM stats 
            WHERE (user_username = ? OR user_email = ?) AND user_is_logged_in = 1
        `, [username, username]);
        
        const data = allTimeData[0];
        
        res.json({ 
            username: username,
            all_time_videos: data.all_time_videos || 0,
            all_time_ads: data.all_time_ads || 0,
            total_sessions: data.total_sessions || 0,
            first_date: data.first_date,
            last_date: data.last_date,
            last_activity: data.last_activity
        });
    } catch (error) {
        console.error('查询用户历史累计失败:', error);
        res.status(500).json({ error: '查询失败' });
    }
});

// 调试API：查看数据库中的所有数据
app.get('/api/debug/stats', async (req, res) => {
    try {
        const [rows] = await db.execute('SELECT * FROM stats ORDER BY created_at DESC LIMIT 10');
        console.log('调试：数据库中的统计记录:', rows);
        res.json({ 
            success: true,
            count: rows.length,
            data: rows
        });
    } catch (error) {
        console.error('调试查询失败:', error);
        res.status(500).json({ error: '查询失败' });
    }
});

// 发送统计报告邮件
app.post('/api/email/send-report', async (req, res) => {
    const { user_id, user_username, user_email } = req.body;
    
    try {
        // 获取用户信息
        let user = null;
        if (user_id) {
            const [userRows] = await db.execute('SELECT * FROM users WHERE id = ?', [user_id]);
            if (userRows.length > 0) {
                user = userRows[0];
            }
        } else if (user_username) {
            const [userRows] = await db.execute('SELECT * FROM users WHERE username = ?', [user_username]);
            if (userRows.length > 0) {
                user = userRows[0];
            }
        } else if (user_email) {
            const [userRows] = await db.execute('SELECT * FROM users WHERE email = ?', [user_email]);
            if (userRows.length > 0) {
                user = userRows[0];
            }
        }
        
        if (!user) {
            return res.status(404).json({ error: '用户不存在' });
        }
        
        // 检查是否启用了邮件通知
        if (!user.email_notifications_enabled) {
            return res.status(400).json({ error: '用户未启用邮件通知' });
        }
        
        // 获取通知邮箱
        const notificationEmail = user.notification_email || user.email;
        if (!notificationEmail) {
            return res.status(400).json({ error: '用户未设置通知邮箱' });
        }
        
        // 获取用户统计数据
        const [statsRows] = await db.execute(`
            SELECT 
                MAX(total_videos) as total_videos,
                MAX(total_ads) as total_ads,
                SUM(CASE WHEN date = CURDATE() THEN today_videos ELSE 0 END) as today_videos,
                SUM(CASE WHEN date = CURDATE() THEN today_ads ELSE 0 END) as today_ads
            FROM stats 
            WHERE user_id = ?
        `, [user.id]);
        
        const statsData = statsRows[0] || {
            total_videos: 0,
            total_ads: 0,
            today_videos: 0,
            today_ads: 0
        };
        
        // 生成HTML邮件内容
        const htmlContent = generateStatsReportHTML(user, statsData);
        
        // 发送邮件
        const success = await sendEmail(
            notificationEmail,
            `PlayOnTube 统计报告 - ${new Date().toLocaleDateString('zh-CN')}`,
            htmlContent
        );
        
        if (success) {
            res.json({ 
                success: true, 
                message: '统计报告邮件发送成功',
                sent_to: notificationEmail
            });
        } else {
            res.status(500).json({ error: '邮件发送失败' });
        }
        
    } catch (error) {
        console.error('发送统计报告邮件失败:', error);
        res.status(500).json({ error: '发送失败' });
    }
});

// 设置用户邮件通知
app.post('/api/email/settings', async (req, res) => {
    const { user_id, notification_email, email_notifications_enabled } = req.body;
    
    try {
        if (!user_id) {
            return res.status(400).json({ error: '缺少用户ID' });
        }
        
        const updateSQL = `
            UPDATE users SET 
                notification_email = ?,
                email_notifications_enabled = ?,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `;
        
        await db.execute(updateSQL, [
            notification_email || null,
            email_notifications_enabled || false,
            user_id
        ]);
        
        res.json({ 
            success: true, 
            message: '邮件通知设置更新成功'
        });
        
    } catch (error) {
        console.error('更新邮件通知设置失败:', error);
        res.status(500).json({ error: '更新失败' });
    }
});

// 发送测试邮件
app.post('/api/email/test', async (req, res) => {
    const { email } = req.body;
    
    try {
        if (!email) {
            return res.status(400).json({ error: '缺少邮箱地址' });
        }
        
        const testHTML = `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                body { font-family: Arial, sans-serif; padding: 20px; }
                .test-email { background: #f0f8ff; padding: 20px; border-radius: 10px; }
            </style>
        </head>
        <body>
            <div class="test-email">
                <h2>🧪 邮件测试</h2>
                <p>这是一封测试邮件，用于验证 PlayOnTube 统计系统的邮件功能是否正常工作。</p>
                <p>发送时间: ${new Date().toLocaleString('zh-CN')}</p>
                <p>如果您收到这封邮件，说明邮件系统配置正确！</p>
            </div>
        </body>
        </html>
        `;
        
        const success = await sendEmail(
            email,
            'PlayOnTube 统计系统 - 邮件测试',
            testHTML
        );
        
        if (success) {
            res.json({ 
                success: true, 
                message: '测试邮件发送成功'
            });
        } else {
            res.status(500).json({ error: '测试邮件发送失败' });
        }
        
    } catch (error) {
        console.error('发送测试邮件失败:', error);
        res.status(500).json({ error: '发送失败' });
    }
});

// 网站超时检测通知
app.post('/api/notification/timeout', async (req, res) => {
    const { user_username, user_email, user_display_name, error_details, timestamp } = req.body;
    
    try {
        console.log('收到网站超时通知:', {
            user: user_username || user_email,
            error: error_details,
            timestamp: timestamp
        });
        
        // 查找用户并获取通知邮箱
        let notificationEmail = null;
        let user = null;
        
        if (user_username || user_email) {
            const [userRows] = await db.execute(`
                SELECT notification_email, email_notifications_enabled, email
                FROM users 
                WHERE username = ? OR email = ?
            `, [user_username || '', user_email || '']);
            
            if (userRows.length > 0) {
                user = userRows[0];
                if (user.email_notifications_enabled) {
                    notificationEmail = user.notification_email || user.email;
                }
            }
        }
        
        // 如果没有找到用户或用户未启用通知，发送到默认邮箱
        if (!notificationEmail) {
            notificationEmail = '2046203578@qq.com'; // 默认通知邮箱
        }
        
        // 生成超时通知邮件内容
        const timeoutHTML = `
        <!DOCTYPE html>
        <html lang="zh-CN">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>PlayOnTube 网站超时通知</title>
            <style>
                body {
                    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    line-height: 1.6;
                    color: #333;
                    max-width: 600px;
                    margin: 0 auto;
                    padding: 20px;
                    background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
                    min-height: 100vh;
                }
                .container {
                    background: white;
                    border-radius: 15px;
                    padding: 30px;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.2);
                    margin: 20px 0;
                }
                .header {
                    text-align: center;
                    margin-bottom: 30px;
                    padding-bottom: 20px;
                    border-bottom: 3px solid #ff6b6b;
                }
                .header h1 {
                    color: #ff6b6b;
                    margin: 0;
                    font-size: 2.5em;
                    font-weight: 300;
                }
                .alert-icon {
                    font-size: 4em;
                    margin-bottom: 20px;
                }
                .alert-section {
                    background: #fff3cd;
                    border: 1px solid #ffeaa7;
                    border-radius: 10px;
                    padding: 20px;
                    margin: 20px 0;
                }
                .alert-section h3 {
                    color: #856404;
                    margin: 0 0 15px 0;
                }
                .info-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 15px;
                    margin: 20px 0;
                }
                .info-item {
                    background: #f8f9fa;
                    padding: 15px;
                    border-radius: 8px;
                    border-left: 4px solid #ff6b6b;
                }
                .info-label {
                    font-weight: bold;
                    color: #666;
                    font-size: 0.9em;
                }
                .info-value {
                    color: #333;
                    margin-top: 5px;
                }
                .footer {
                    text-align: center;
                    margin-top: 40px;
                    padding-top: 20px;
                    border-top: 2px solid #eee;
                    color: #666;
                }
                .action-buttons {
                    text-align: center;
                    margin: 30px 0;
                }
                .action-btn {
                    display: inline-block;
                    padding: 12px 24px;
                    margin: 0 10px;
                    background: #ff6b6b;
                    color: white;
                    text-decoration: none;
                    border-radius: 8px;
                    font-weight: bold;
                    transition: background-color 0.3s;
                }
                .action-btn:hover {
                    background: #ee5a24;
                }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <div class="alert-icon">⚠️</div>
                    <h1>网站超时警告</h1>
                    <p>PlayOnTube 网站访问超时</p>
                </div>
                
                <div class="alert-section">
                    <h3>🚨 检测到网站访问超时</h3>
                    <p>系统检测到 PlayOnTube 网站出现访问超时问题，可能影响正常使用。</p>
                </div>
                
                <div class="info-grid">
                    <div class="info-item">
                        <div class="info-label">检测用户</div>
                        <div class="info-value">${user_display_name || user_username || user_email || '未知用户'}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">检测时间</div>
                        <div class="info-value">${new Date(timestamp || Date.now()).toLocaleString('zh-CN')}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">错误类型</div>
                        <div class="info-value">ERR_TIMED_OUT</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">网站地址</div>
                        <div class="info-value">www.playontube.com</div>
                    </div>
                </div>
                
                <div class="action-buttons">
                    <a href="https://www.playontube.com" target="_blank" class="action-btn">
                        🔗 访问网站
                    </a>
                    <a href="http://117.72.214.35" target="_blank" class="action-btn">
                        📊 查看统计面板
                    </a>
                </div>
                
                <div class="footer">
                    <p>此邮件由 PlayOnTube 统计系统自动发送</p>
                    <p>如需取消订阅，请联系管理员</p>
                </div>
            </div>
        </body>
        </html>
        `;
        
        // 发送超时通知邮件
        const success = await sendEmail(
            notificationEmail,
            `🚨 PlayOnTube 网站超时警告 - ${new Date().toLocaleDateString('zh-CN')}`,
            timeoutHTML
        );
        
        if (success) {
            console.log('超时通知邮件发送成功，收件人:', notificationEmail);
            res.json({ 
                success: true, 
                message: '超时通知邮件发送成功',
                sent_to: notificationEmail
            });
        } else {
            console.error('超时通知邮件发送失败');
            res.status(500).json({ error: '邮件发送失败' });
        }
        
    } catch (error) {
        console.error('处理超时通知失败:', error);
        res.status(500).json({ error: '处理失败' });
    }
});

// 启动服务器
async function startServer() {
    try {
        // 连接数据库
        await connectDatabase();
        
        // 启动HTTP服务器
        app.listen(PORT, () => {
            console.log(`服务器运行在 http://localhost:${PORT}`);
            console.log('API 端点:');
            console.log('  GET  /api/health - 健康检查');
            console.log('  POST /api/stats - 上传统计数据');
            console.log('  POST /api/stats/batch - 批量上传统计数据');
            console.log('  GET  /api/stats - 获取统计数据');
            console.log('  GET  /api/stats/today - 获取今日统计');
            console.log('  GET  /api/stats/summary - 获取历史统计汇总');
            console.log('  GET  /api/stats/overall - 获取总体统计数据');
            console.log('  GET  /api/stats/users - 获取用户统计信息');
            console.log('  GET  /api/stats/user/:username - 获取特定用户统计');
            console.log('  GET  /api/stats/user/:username/all-time - 获取用户历史累计');
            console.log('  POST /api/stats/cleanup - 清理重复数据');
            console.log('  POST /api/stats/fix-totals - 修复历史累计数据');
            console.log('  GET  /api/users - 获取所有用户列表');
            console.log('  GET  /api/users/:id - 获取特定用户信息');
            console.log('  GET  /api/users/find/:identifier - 通过邮箱或用户名查找用户');
            console.log('  POST /api/users/login - 用户登录');
            console.log('  POST /api/users/change-password - 修改密码');
            console.log('  POST /api/email/send-report - 发送统计报告邮件');
            console.log('  POST /api/email/settings - 设置用户邮件通知');
            console.log('  POST /api/email/test - 发送测试邮件');
            console.log('  POST /api/notification/timeout - 网站超时通知');
        });
    } catch (error) {
        console.error('服务器启动失败:', error);
        process.exit(1);
    }
}

// 优雅关闭
process.on('SIGINT', async () => {
    console.log('正在关闭服务器...');
    if (db) {
        try {
            await db.end();
            console.log('数据库连接已关闭');
        } catch (error) {
            console.error('关闭数据库失败:', error);
        }
    }
    process.exit(0);
});

// 启动服务器
startServer();
