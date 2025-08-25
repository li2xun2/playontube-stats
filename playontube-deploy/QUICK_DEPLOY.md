# 🚀 PlayOnTube 快速部署指南

## 📋 部署选项

### 选项1: 直接部署（推荐）
```bash
# 1. 上传文件到服务器
scp -r playontube-deploy/* root@117.72.214.35:/opt/playontube-stats/

# 2. 连接到服务器
ssh root@117.72.214.35

# 3. 运行部署脚本
cd /opt/playontube-stats
chmod +x deploy_ubuntu.sh
./deploy_ubuntu.sh
```

### 选项2: Docker部署
```bash
# 1. 上传文件到服务器
scp -r playontube-deploy/* root@117.72.214.35:/opt/playontube-stats/

# 2. 连接到服务器
ssh root@117.72.214.35

# 3. 使用Docker部署
cd /opt/playontube-stats
docker-compose up -d
```

## 🌐 访问地址

部署完成后，可以通过以下地址访问：

- **前端统计面板**: `http://117.72.214.35:3000`
- **API健康检查**: `http://117.72.214.35:3000/api/health`
- **API文档**: `http://117.72.214.35:3000/api/stats`

## 📊 功能特性

### 前端统计面板
- ✅ 实时统计数据展示
- ✅ 今日/历史数据对比
- ✅ 用户统计信息
- ✅ 趋势图表分析
- ✅ 响应式设计
- ✅ 自动刷新

### API接口
- ✅ 数据上传: `POST /api/stats`
- ✅ 今日统计: `GET /api/stats/today`
- ✅ 历史汇总: `GET /api/stats/summary`
- ✅ 用户统计: `GET /api/stats/users`
- ✅ 详细数据: `GET /api/stats`

## 🔧 管理命令

### PM2管理（直接部署）
```bash
# 查看状态
pm2 status

# 查看日志
pm2 logs playontube-stats-server

# 重启应用
pm2 restart playontube-stats-server

# 停止应用
pm2 stop playontube-stats-server
```

### Docker管理（Docker部署）
```bash
# 查看容器状态
docker-compose ps

# 查看日志
docker-compose logs -f

# 重启服务
docker-compose restart

# 停止服务
docker-compose down
```

## 📱 油猴脚本配置

更新你的油猴脚本中的API地址：
```javascript
const API_BASE = 'http://117.72.214.35:3000/api';
```

## 🎯 下一步

1. 选择部署方式（推荐直接部署）
2. 运行部署命令
3. 访问统计面板查看效果
4. 更新油猴脚本API地址
5. 开始使用！

## 🆘 故障排除

如果遇到问题：
1. 检查服务器防火墙是否开放3000端口
2. 检查MySQL数据库连接
3. 查看应用日志: `pm2 logs playontube-stats-server`
4. 检查网络连接: `curl http://localhost:3000/api/health`
