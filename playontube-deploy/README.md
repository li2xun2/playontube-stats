# PlayOnTube 统计服务器

## 🚀 快速使用

### 启动服务
```bash
./start.sh start
```

### 停止服务
```bash
./start.sh stop
```

### 重启服务
```bash
./start.sh restart
```

### 查看状态
```bash
./start.sh status
```

### 查看日志
```bash
./start.sh logs
```

## 🌐 访问地址

- **统计面板**: http://117.72.214.35:3000
- **API健康检查**: http://117.72.214.35:3000/api/health

## 📱 油猴脚本配置

更新你的油猴脚本中的API地址：
```javascript
const API_BASE = 'http://117.72.214.35:3000/api';
```

## 🔧 常用命令

```bash
# 给脚本执行权限
chmod +x start.sh

# 启动服务
./start.sh start

# 查看帮助
./start.sh help

# 安装依赖
npm install

# 修复数据库（如果遇到 user_is_logged_in 字段错误）
node fix_database.js

# 测试邮件功能
node test_email_simple.js
```

## 📧 邮件功能

系统已集成邮件通知功能，支持发送美化的HTML统计报告邮件。

### 配置邮件服务

1. 编辑 `server.js` 中的邮件配置
2. 执行数据库迁移脚本
3. 重启服务器

详细配置请参考：[EMAIL_SETUP.md](./EMAIL_SETUP.md)

### 用户认证API端点

- `POST /api/users/login` - 用户登录（使用邮箱，默认密码：123456）
- `POST /api/users/change-password` - 修改密码
- `GET /api/users/find/:identifier` - 通过邮箱或用户名查找用户

### 邮件API端点

- `POST /api/email/send-report` - 发送统计报告邮件
- `POST /api/email/settings` - 设置用户邮件通知
- `POST /api/email/test` - 发送测试邮件
