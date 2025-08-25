// 全局配置
const CONFIG = {
    // API基础URL
    API_BASE: 'http://117.72.214.35/api',
    
    // 默认分页设置
    DEFAULT_PAGE_SIZE: 20,
    DEFAULT_CURRENT_PAGE: 1,
    
    // 自动刷新设置
    AUTO_REFRESH_INTERVAL: 60 * 1000, // 60秒
    COUNTDOWN_SECONDS: 60,
    
    // 图表设置
    CHART_ANIMATION_DURATION: 500,
    CHART_MAX_DATA_POINTS: 7,
    
    // 防抖延迟
    DEBOUNCE_DELAY: 300,
    CHART_DEBOUNCE_DELAY: 500
};

// 导出配置
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONFIG;
}

// 暴露到全局作用域（用于浏览器环境）
if (typeof window !== 'undefined') {
    window.CONFIG = CONFIG;
}
