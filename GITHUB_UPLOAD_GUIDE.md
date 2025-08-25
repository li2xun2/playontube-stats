# GitHub 上传指南

本指南将帮助您将 PlayOnTube 统计面板项目上传到 GitHub。

## 📋 准备工作

### 1. 安装 Git
确保您的系统已安装 Git：
```bash
git --version
```

如果没有安装，请访问 [Git 官网](https://git-scm.com/) 下载安装。

### 2. 配置 Git
```bash
# 设置用户名和邮箱
git config --global user.name "您的GitHub用户名"
git config --global user.email "您的邮箱地址"
```

### 3. 创建 GitHub 仓库
1. 登录 [GitHub](https://github.com)
2. 点击右上角的 "+" 号，选择 "New repository"
3. 填写仓库信息：
   - Repository name: `playontube-stats` (或您喜欢的名称)
   - Description: `PlayOnTube 统计面板 - 用户行为统计和数据分析系统`
   - 选择 Public 或 Private
   - 不要勾选 "Initialize this repository with a README"
4. 点击 "Create repository"

## 🚀 上传步骤

### 步骤 1: 初始化本地仓库
```bash
# 进入项目目录
cd 分析

# 初始化 Git 仓库
git init
```

### 步骤 2: 添加文件到暂存区
```bash
# 添加所有文件（除了 .gitignore 中排除的文件）
git add .

# 查看将要提交的文件
git status
```

### 步骤 3: 提交更改
```bash
# 创建初始提交
git commit -m "Initial commit: PlayOnTube 统计面板项目

- 前端用户脚本 (Tampermonkey)
- 后端 API 服务器 (Node.js + Express)
- 模块化前端架构
- 用户认证系统
- 数据可视化功能
- 邮件通知系统
- 完整的部署配置"
```

### 步骤 4: 添加远程仓库
```bash
# 替换 YOUR_USERNAME 和 YOUR_REPO_NAME
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git

# 验证远程仓库
git remote -v
```

### 步骤 5: 推送到 GitHub
```bash
# 推送到主分支
git branch -M main
git push -u origin main
```

## 📁 项目文件说明

### 核心文件
- `playontube_complete_standalone.js` - 前端用户脚本
- `playontube-deploy/` - 后端服务目录
- `README.md` - 项目说明文档
- `LICENSE` - MIT 许可证
- `.gitignore` - Git 忽略文件配置

### 配置文件
- `playontube-deploy/package.json` - Node.js 依赖配置
- `playontube-deploy/ecosystem.config.js` - PM2 进程管理配置
- `docker-compose.yml` - Docker 容器配置
- `deploy.sh` - 部署脚本

### 前端模块
- `playontube-deploy/public/js/` - 模块化 JavaScript 文件
- `playontube-deploy/public/index.html` - 主页面

## 🔧 后续维护

### 更新代码
```bash
# 修改代码后
git add .
git commit -m "描述您的更改"
git push origin main
```

### 创建新分支
```bash
# 创建功能分支
git checkout -b feature/new-feature

# 开发完成后合并到主分支
git checkout main
git merge feature/new-feature
git push origin main
```

### 版本标签
```bash
# 创建版本标签
git tag -a v1.0.0 -m "版本 1.0.0 发布"
git push origin v1.0.0
```

## 🌟 GitHub 功能使用

### 1. Issues（问题跟踪）
- 用于报告 Bug
- 提出新功能建议
- 讨论项目改进

### 2. Pull Requests（拉取请求）
- 贡献代码
- 代码审查
- 合并更改

### 3. Wiki（项目维基）
- 创建详细文档
- 使用教程
- 常见问题解答

### 4. Releases（发布版本）
- 标记重要版本
- 提供下载链接
- 发布说明

## 📝 推荐的仓库设置

### 1. 添加仓库描述
在仓库主页添加：
```
PlayOnTube 统计面板 - 用户行为统计和数据分析系统

🚀 功能特性：
- 实时数据收集
- 用户认证系统
- 数据可视化
- 邮件通知
- 模块化架构

🛠️ 技术栈：Node.js, Express, MySQL, JavaScript, Tailwind CSS
```

### 2. 设置主题标签
添加相关标签：
- `javascript`
- `nodejs`
- `express`
- `mysql`
- `tampermonkey`
- `statistics`
- `data-visualization`
- `user-tracking`

### 3. 配置分支保护
1. 进入 Settings > Branches
2. 添加分支保护规则
3. 要求 Pull Request 审查
4. 要求状态检查通过

## 🔒 安全注意事项

### 1. 敏感信息
确保以下信息不会被上传：
- 数据库密码
- API 密钥
- 邮箱授权码
- 服务器 IP 地址

### 2. 环境变量
使用 `.env` 文件存储敏感配置：
```bash
# .env 文件（不要上传到 Git）
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
EMAIL_PASS=your_email_password
```

### 3. 配置文件模板
创建 `config.example.js` 作为配置模板：
```javascript
// config.example.js
module.exports = {
    database: {
        host: 'localhost',
        user: 'your_username',
        password: 'your_password',
        database: 'playontube_stats'
    },
    email: {
        host: 'smtp.qq.com',
        user: 'your_email@qq.com',
        pass: 'your_authorization_code'
    }
};
```

## 📞 获取帮助

如果在过程中遇到问题：

1. **Git 相关问题**：
   - 查看 [Git 官方文档](https://git-scm.com/doc)
   - 搜索 Stack Overflow

2. **GitHub 相关问题**：
   - 查看 [GitHub 帮助文档](https://help.github.com/)
   - 访问 GitHub 社区论坛

3. **项目相关问题**：
   - 在仓库中创建 Issue
   - 查看项目 README 文档

## 🎉 完成！

恭喜！您的项目已成功上传到 GitHub。现在您可以：

- 分享项目链接给其他人
- 接受社区贡献
- 使用 GitHub 的各种功能管理项目
- 部署到各种云平台

记得定期更新项目，保持代码的活跃度！
