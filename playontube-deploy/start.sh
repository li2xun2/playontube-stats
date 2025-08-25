#!/bin/bash

# PlayOnTube 统计服务器管理脚本
# 使用方法: ./start.sh [start|stop|restart|status|logs]

APP_NAME="playontube-stats-server"
APP_DIR="/opt/playontube-stats/playontube-deploy"

# 颜色定义
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 打印消息
print_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# 启动服务
start_service() {
    print_info "启动 PlayOnTube 统计服务器..."
    cd $APP_DIR
    pm2 start ecosystem.config.js --env production
    if [ $? -eq 0 ]; then
        print_info "服务启动成功！"
        print_info "访问地址: http://117.72.214.35:3000"
    else
        print_error "服务启动失败！"
    fi
}

# 停止服务
stop_service() {
    print_info "停止 PlayOnTube 统计服务器..."
    pm2 stop $APP_NAME 2>/dev/null || true
    pm2 delete $APP_NAME 2>/dev/null || true
    print_info "服务已停止"
}

# 重启服务
restart_service() {
    print_info "重启 PlayOnTube 统计服务器..."
    pm2 restart $APP_NAME
    if [ $? -eq 0 ]; then
        print_info "服务重启成功！"
        print_info "访问地址: http://117.72.214.35:3000"
    else
        print_error "服务重启失败！"
    fi
}

# 查看状态
show_status() {
    print_info "PlayOnTube 统计服务器状态:"
    echo ""
    pm2 status
}

# 查看日志
show_logs() {
    print_info "显示实时日志 (按 Ctrl+C 退出):"
    pm2 logs $APP_NAME
}

# 显示帮助
show_help() {
    echo "PlayOnTube 统计服务器管理脚本"
    echo ""
    echo "使用方法: $0 [命令]"
    echo ""
    echo "可用命令:"
    echo "  start     - 启动服务"
    echo "  stop      - 停止服务"
    echo "  restart   - 重启服务"
    echo "  status    - 查看服务状态"
    echo "  logs      - 查看实时日志"
    echo "  help      - 显示此帮助信息"
    echo ""
    echo "示例:"
    echo "  $0 start      # 启动服务"
    echo "  $0 stop       # 停止服务"
    echo "  $0 restart    # 重启服务"
    echo "  $0 status     # 查看状态"
}

# 主函数
case "$1" in
    "start")
        start_service
        ;;
    "stop")
        stop_service
        ;;
    "restart")
        restart_service
        ;;
    "status")
        show_status
        ;;
    "logs")
        show_logs
        ;;
    "help"|"--help"|"-h"|"")
        show_help
        ;;
    *)
        print_error "未知命令: $1"
        echo ""
        show_help
        exit 1
        ;;
esac
