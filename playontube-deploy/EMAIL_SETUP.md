# PlayOnTube 统计系统 - 邮件功能配置指南

## 概述

本系统已集成邮件通知功能，支持向用户发送美化的HTML统计报告邮件。

## 功能特性

- 📧 发送美化的HTML统计报告邮件
- 🎨 响应式设计，支持移动端查看
- 📊 包含用户统计数据和进度条
- 🎯 显示今日目标和完成状态
- ⚙️ 支持自定义通知邮箱设置

## 邮件配置

### 1. 修改邮件服务器配置

在 `server.js` 文件中找到邮件配置部分：

```javascript
const emailConfig = {
    host: 'smtp.qq.com', // QQ邮箱SMTP服务器
    port: 587,
    secure: false, // true for 465, false for other ports
    auth: {
        user: 'your-email@qq.com', // 发件人邮箱
        pass: 'your-app-password' // 邮箱授权码
    }
};
```

### 2. 支持的邮件服务商

#### QQ邮箱
```javascript
host: 'smtp.qq.com',
port: 587,
secure: false
```

#### 163邮箱
```javascript
host: 'smtp.163.com',
port: 587,
secure: false
```

#### Gmail
```javascript
host: 'smtp.gmail.com',
port: 587,
secure: false
```

#### 企业邮箱
```javascript
host: 'smtp.your-company.com',
port: 587,
secure: false
```

### 3. 获取邮箱授权码

#### QQ邮箱
1. 登录QQ邮箱
2. 点击"设置" → "账户"
3. 找到"POP3/IMAP/SMTP/Exchange/CardDAV/CalDAV服务"
4. 开启"POP3/SMTP服务"
5. 按照提示获取授权码

#### 163邮箱
1. 登录163邮箱
2. 点击"设置" → "POP3/SMTP/IMAP"
3. 开启"SMTP服务"
4. 获取授权码

## 数据库迁移

### 执行迁移脚本

```bash
mysql -u root -p playontube_stats < migrate_add_email_fields.sql
```

### 手动执行SQL

```sql
-- 添加通知邮箱字段
ALTER TABLE users ADD COLUMN notification_email VARCHAR(100) AFTER display_name;

-- 添加邮件通知启用状态字段
ALTER TABLE users ADD COLUMN email_notifications_enabled BOOLEAN DEFAULT FALSE AFTER is_active;

-- 创建索引
CREATE INDEX idx_users_notification_email ON users(notification_email);
CREATE INDEX idx_users_email_notifications_enabled ON users(email_notifications_enabled);
```

## API 端点

### 1. 发送统计报告邮件
```
POST /api/email/send-report
Content-Type: application/json

{
    "user_id": 1,
    "user_username": "username",
    "user_email": "user@example.com"
}
```

### 2. 设置用户邮件通知
```
POST /api/email/settings
Content-Type: application/json

{
    "user_id": 1,
    "notification_email": "notify@example.com",
    "email_notifications_enabled": true
}
```

### 3. 发送测试邮件
```
POST /api/email/test
Content-Type: application/json

{
    "email": "test@example.com"
}
```

## 安装依赖

```bash
npm install nodemailer@^6.9.7
```

## 邮件模板

系统使用响应式HTML模板，包含：

- 🎨 渐变背景和现代化设计
- 📊 统计卡片网格布局
- 📈 进度条显示
- 🎯 目标完成状态
- 📱 移动端适配

## 安全注意事项

1. **不要将邮箱密码直接写在代码中**
2. **使用环境变量存储敏感信息**
3. **定期更换邮箱授权码**
4. **限制邮件发送频率**

### 使用环境变量（推荐）

创建 `.env` 文件：

```env
EMAIL_HOST=smtp.qq.com
EMAIL_PORT=587
EMAIL_USER=your-email@qq.com
EMAIL_PASS=your-app-password
```

修改 `server.js`：

```javascript
require('dotenv').config();

const emailConfig = {
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    secure: false,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
};
```

## 测试邮件功能

1. 启动服务器
2. 发送测试邮件：
```bash
curl -X POST http://localhost:3000/api/email/test \
  -H "Content-Type: application/json" \
  -d '{"email": "your-test-email@example.com"}'
```

## 故障排除

### 常见问题

1. **邮件发送失败**
   - 检查邮箱配置是否正确
   - 确认授权码是否有效
   - 检查网络连接

2. **邮件被标记为垃圾邮件**
   - 配置SPF记录
   - 使用企业邮箱
   - 添加发件人认证

3. **数据库字段不存在**
   - 执行迁移脚本
   - 检查数据库连接

## 联系支持

如有问题，请联系系统管理员或查看服务器日志。
