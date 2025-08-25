// 统计管理模块
class StatsManager {
    constructor() {
        this.stats = {
            daily: {},
            weekly: {},
            monthly: {}
        };
        this.loadStats();
    }
    
    // 加载统计数据
    loadStats() {
        try {
            const savedStats = localStorage.getItem('playontube_stats');
            if (savedStats) {
                this.stats = JSON.parse(savedStats);
            }
        } catch (error) {
            console.error('加载统计数据失败:', error);
        }
    }
    
    // 保存统计数据
    saveStats() {
        try {
            localStorage.setItem('playontube_stats', JSON.stringify(this.stats));
        } catch (error) {
            console.error('保存统计数据失败:', error);
        }
    }
    
    // 添加统计数据
    addStats(type, date, data) {
        const dateKey = this.formatDate(date);
        
        if (!this.stats[type][dateKey]) {
            this.stats[type][dateKey] = {
                videos: 0,
                ads: 0,
                sessions: 0,
                total_time: 0,
                last_updated: new Date().toISOString()
            };
        }
        
        this.stats[type][dateKey].videos += data.videos || 0;
        this.stats[type][dateKey].ads += data.ads || 0;
        this.stats[type][dateKey].sessions += data.sessions || 0;
        this.stats[type][dateKey].total_time += data.total_time || 0;
        this.stats[type][dateKey].last_updated = new Date().toISOString();
        
        this.saveStats();
    }
    
    // 获取统计数据
    getStats(type, date = null) {
        if (date) {
            const dateKey = this.formatDate(date);
            return this.stats[type][dateKey] || null;
        }
        return this.stats[type];
    }
    
    // 获取今日统计
    getTodayStats() {
        const today = new Date();
        return this.getStats('daily', today);
    }
    
    // 获取本周统计
    getWeekStats() {
        const weekStart = this.getWeekStart();
        const weekEnd = this.getWeekEnd();
        const weekStats = {
            videos: 0,
            ads: 0,
            sessions: 0,
            total_time: 0
        };
        
        for (let d = new Date(weekStart); d <= weekEnd; d.setDate(d.getDate() + 1)) {
            const dayStats = this.getStats('daily', d);
            if (dayStats) {
                weekStats.videos += dayStats.videos;
                weekStats.ads += dayStats.ads;
                weekStats.sessions += dayStats.sessions;
                weekStats.total_time += dayStats.total_time;
            }
        }
        
        return weekStats;
    }
    
    // 获取本月统计
    getMonthStats() {
        const monthStart = this.getMonthStart();
        const monthEnd = this.getMonthEnd();
        const monthStats = {
            videos: 0,
            ads: 0,
            sessions: 0,
            total_time: 0
        };
        
        for (let d = new Date(monthStart); d <= monthEnd; d.setDate(d.getDate() + 1)) {
            const dayStats = this.getStats('daily', d);
            if (dayStats) {
                monthStats.videos += dayStats.videos;
                monthStats.ads += dayStats.ads;
                monthStats.sessions += dayStats.sessions;
                monthStats.total_time += dayStats.total_time;
            }
        }
        
        return monthStats;
    }
    
    // 生成统计报告
    generateReport() {
        const today = this.getTodayStats();
        const week = this.getWeekStats();
        const month = this.getMonthStats();
        
        return {
            today: today || { videos: 0, ads: 0, sessions: 0, total_time: 0 },
            week: week,
            month: month,
            generated_at: new Date().toISOString()
        };
    }
    
    // 格式化日期
    formatDate(date) {
        const d = new Date(date);
        return d.toISOString().split('T')[0];
    }
    
    // 获取本周开始日期
    getWeekStart() {
        const now = new Date();
        const dayOfWeek = now.getDay();
        const diff = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
        return new Date(now.setDate(diff));
    }
    
    // 获取本周结束日期
    getWeekEnd() {
        const weekStart = this.getWeekStart();
        return new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000);
    }
    
    // 获取本月开始日期
    getMonthStart() {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), 1);
    }
    
    // 获取本月结束日期
    getMonthEnd() {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth() + 1, 0);
    }
    
    // 清理旧数据（保留30天）
    cleanupOldData() {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        Object.keys(this.stats.daily).forEach(dateKey => {
            if (dateKey < this.formatDate(thirtyDaysAgo)) {
                delete this.stats.daily[dateKey];
            }
        });
        
        this.saveStats();
    }
    
    // 导出统计数据
    exportStats() {
        return {
            stats: this.stats,
            report: this.generateReport(),
            exported_at: new Date().toISOString()
        };
    }
    
    // 导入统计数据
    importStats(data) {
        try {
            if (data.stats) {
                this.stats = data.stats;
                this.saveStats();
                return true;
            }
        } catch (error) {
            console.error('导入统计数据失败:', error);
        }
        return false;
    }
}

// 将类暴露到全局作用域，供主脚本使用
window.StatsManager = StatsManager;
