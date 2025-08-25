# 🔄 重启应用命令

## 在服务器上运行以下命令：

```bash
# 1. 停止当前应用
pm2 stop playontube-stats-server

# 2. 删除应用
pm2 delete playontube-stats-server

# 3. 重新启动应用
pm2 start ecosystem.config.js --env production

# 4. 检查状态
pm2 status

# 5. 查看日志
pm2 logs playontube-stats-server

# 6. 测试API
curl http://localhost:3000/api/health
```

## 如果还有问题，可以尝试：

```bash
# 1. 查看详细错误日志
pm2 logs playontube-stats-server --err

# 2. 手动启动测试
cd /opt/playontube-stats/playontube-deploy
node server.js
```

## 修复内容：
- 修复了MySQL查询参数类型错误
- 确保limit参数始终是有效数字
- 添加了默认值处理
