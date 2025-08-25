# PlayOnTube 统计服务器部署指南

## 🚀 Ubuntu服务器部署

### 前提条件
- Ubuntu 18.04+ 服务器
- 已安装MySQL数据库（117.72.214.35:13306）
- 服务器IP: 117.72.214.35

### 部署步骤

#### 1. 上传文件到服务器
```bash
# 使用scp上传文件
scp -r ./* root@117.72.214.35:/opt/playontube-stats/
```

#### 2. 连接到服务器
```bash
ssh root@117.72.214.35
```

#### 3. 运行部署脚本
```bash
cd /opt/playontube-stats
chmod +x deploy_ubuntu.sh
./deploy_ubuntu.sh
```

#### 4. 验证部署
```bash
# 检查服务状态
pm2 status

# 查看日志
pm2 logs playontube-stats-server

# 测试API
curl http://localhost:3000/api/health
```

### 管理命令

#### PM2管理
```bash
# 查看状态
pm2 status

# 查看日志
pm2 logs playontube-stats-server

# 重启应用
pm2 restart playontube-stats-server

# 停止应用
pm2 stop playontube-stats-server

# 删除应用
pm2 delete playontube-stats-server
```

#### 系统服务管理（可选）
```bash
# 安装systemd服务
sudo cp playontube-stats.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable playontube-stats
sudo systemctl start playontube-stats

# 管理服务
sudo systemctl status playontube-stats
sudo systemctl restart playontube-stats
sudo systemctl stop playontube-stats
```

### Nginx配置（可选）

如果需要使用Nginx反向代理：

```bash
# 安装Nginx
sudo apt install nginx

# 复制配置文件
sudo cp nginx.conf /etc/nginx/sites-available/playontube-stats
sudo ln -s /etc/nginx/sites-available/playontube-stats /etc/nginx/sites-enabled/

# 测试配置
sudo nginx -t

# 重启Nginx
sudo systemctl restart nginx
```

### 防火墙配置

```bash
# 开放端口
sudo ufw allow 3000/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# 启用防火墙
sudo ufw --force enable
```

### 监控和维护

#### 查看应用状态
```bash
# PM2状态
pm2 monit

# 系统资源
htop

# 磁盘使用
df -h

# 内存使用
free -h
```

#### 日志管理
```bash
# 查看应用日志
tail -f /opt/playontube-stats/logs/combined.log

# 查看错误日志
tail -f /opt/playontube-stats/logs/err.log

# 查看输出日志
tail -f /opt/playontube-stats/logs/out.log
```

### 故障排除

#### 常见问题

1. **端口被占用**
```bash
# 查看端口占用
netstat -tulpn | grep :3000

# 杀死进程
sudo kill -9 <PID>
```

2. **数据库连接失败**
```bash
# 检查MySQL服务
sudo systemctl status mysql

# 检查端口
telnet 117.72.214.35 13306
```

3. **权限问题**
```bash
# 修复权限
sudo chown -R $USER:$USER /opt/playontube-stats
chmod +x /opt/playontube-stats/deploy_ubuntu.sh
```

### API端点

部署完成后，可以通过以下地址访问API：

- 健康检查: `http://117.72.214.35:3000/api/health`
- 上传统计: `http://117.72.214.35:3000/api/stats`
- 获取统计: `http://117.72.214.35:3000/api/stats`
- 用户统计: `http://117.72.214.35:3000/api/stats/users`

### 更新部署

当需要更新应用时：

```bash
# 1. 上传新文件
scp -r ./* root@117.72.214.35:/opt/playontube-stats/

# 2. 重启应用
pm2 restart playontube-stats-server

# 3. 验证更新
curl http://localhost:3000/api/health
```
