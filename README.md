# PlayOnTube 统计面板

一个用于 PlayOnTube 网站的用户行为统计和数据分析系统，包含前端用户脚本和后端统计服务。

## 🚀 功能特性

- **实时数据收集**: 自动收集用户视频播放和广告观看数据
- **用户认证系统**: 简化的登录系统，支持邮箱登录
- **数据可视化**: 交互式图表展示趋势数据
- **日期范围筛选**: 支持自定义日期范围查询
- **邮件通知**: 支持网站异常时的邮件通知
- **模块化架构**: 前端采用模块化 JavaScript 结构
- **响应式设计**: 适配各种设备屏幕

## 📁 项目结构

```
├── playontube_complete_standalone.js  # 前端用户脚本（Tampermonkey）
├── playontube-deploy/                 # 后端服务部署目录
│   ├── server.js                      # 主服务器文件
│   ├── public/                        # 前端静态文件
│   │   ├── index.html                 # 主页面
│   │   └── js/                        # 模块化 JavaScript 文件
│   │       ├── config.js              # 全局配置
│   │       ├── utils.js               # 工具函数
│   │       ├── api.js                 # API 服务
│   │       ├── chart.js               # 图表管理
│   │       ├── pagination.js          # 分页管理
│   │       ├── auth.js                # 用户认证
│   │       ├── settings.js            # 用户设置
│   │       ├── ui.js                  # UI 管理
│   │       ├── refresh.js             # 自动刷新
│   │       └── app.js                 # 主应用
│   ├── package.json                   # Node.js 依赖
│   ├── ecosystem.config.js            # PM2 配置
│   └── nginx.conf                     # Nginx 配置
├── deploy.sh                          # 部署脚本
├── docker-compose.yml                 # Docker 配置
└── README.md                          # 项目说明
```

## 🛠️ 技术栈

### 前端
- **JavaScript (ES6+)**: 核心开发语言
- **Tailwind CSS**: 样式框架
- **Chart.js**: 数据可视化
- **模块化架构**: 类似 Vue.js 的组织方式

### 后端
- **Node.js**: 运行环境
- **Express.js**: Web 框架
- **MySQL**: 数据库
- **Nodemailer**: 邮件服务
- **PM2**: 进程管理

## 📦 安装和部署

### 1. 环境要求

- Node.js 16+
- MySQL 8.0+
- Nginx (可选)

### 2. 后端部署

```bash
# 克隆项目
git clone <repository-url>
cd playontube-deploy

# 安装依赖
npm install

# 配置数据库
# 1. 创建数据库
mysql -u root -p
CREATE DATABASE playontube_stats;

# 2. 修改数据库配置（在 server.js 中）
const dbConfig = {
    host: 'localhost',
    user: 'your_username',
    password: 'your_password',
    database: 'playontube_stats'
};

# 启动服务
npm start

# 或使用 PM2
pm2 start ecosystem.config.js
```

### 3. 前端用户脚本

1. 安装 Tampermonkey 浏览器扩展
2. 创建新脚本
3. 复制 `playontube_complete_standalone.js` 的内容
4. 修改 API 地址为您的服务器地址
5. 保存并启用脚本

### 4. 使用 Docker 部署（可选）

```bash
# 构建镜像
docker build -t playontube-stats .

# 运行容器
docker-compose up -d
```

## 🔧 配置说明

### 数据库配置

在 `server.js` 中修改数据库连接配置：

```javascript
const dbConfig = {
    host: 'localhost',
    user: 'your_username',
    password: 'your_password',
    database: 'playontube_stats'
};
```

### 邮件配置

在 `server.js` 中配置邮件服务：

```javascript
const emailConfig = {
    host: 'smtp.qq.com',
    port: 587,
    secure: false,
    auth: {
        user: 'your_email@qq.com',
        pass: 'your_authorization_code'
    }
};
```

### 前端配置

在 `playontube-deploy/public/js/config.js` 中修改 API 地址：

```javascript
const CONFIG = {
    API_BASE: 'http://your-server-ip:3000/api',
    // 其他配置...
};
```

## 📊 功能模块

### 1. 数据收集模块
- 自动收集用户行为数据
- 支持批量数据上传
- 数据验证和清洗

### 2. 用户认证模块
- 邮箱登录系统
- 密码修改功能
- 会话管理

### 3. 数据展示模块
- 实时统计面板
- 趋势图表
- 用户详情查看
- 日期范围筛选

### 4. 通知模块
- 网站异常检测
- 邮件通知
- 自定义通知设置

## 🔍 API 接口

### 统计数据接口
- `GET /api/stats` - 获取统计数据
- `GET /api/stats/today` - 获取今日统计
- `GET /api/stats/overall` - 获取总体统计
- `GET /api/stats/users` - 获取用户统计

### 用户管理接口
- `POST /api/users/login` - 用户登录
- `POST /api/users/change-password` - 修改密码
- `GET /api/users/:id` - 获取用户信息

### 邮件接口
- `POST /api/email/settings` - 保存邮件设置
- `POST /api/email/test` - 发送测试邮件
- `POST /api/notification/timeout` - 超时通知

## 🚨 注意事项

1. **安全性**: 请修改默认密码和敏感配置
2. **数据库**: 定期备份数据库数据
3. **日志**: 监控服务器日志，及时处理异常
4. **性能**: 根据数据量调整数据库和服务器配置

## 🤝 贡献指南

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情

## 📞 联系方式

如有问题或建议，请通过以下方式联系：

- 创建 Issue
- 发送邮件至项目维护者

## 🔄 更新日志

### v1.0.0 (2025-01-XX)
- 初始版本发布
- 基础统计功能
- 用户认证系统
- 模块化前端架构
- 邮件通知功能
