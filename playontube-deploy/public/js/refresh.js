// 自动刷新管理模块

// 自动刷新相关变量
let autoRefreshInterval = null;
let countdownInterval = null;
let countdownSeconds = CONFIG.COUNTDOWN_SECONDS;

// 防抖的刷新函数
const debouncedRefresh = debounce(refreshData, CONFIG.DEBOUNCE_DELAY);

// 图表渲染防抖
const debouncedChartRender = debounce((data) => {
    if (data && data.length > 0) {
        updateChart(data);
    }
}, CONFIG.CHART_DEBOUNCE_DELAY);

// 刷新所有数据
async function refreshData() {
    showLoading();
    
    try {
        // 获取当前日期范围
        const startDate = document.getElementById('start-date').value;
        const endDate = document.getElementById('end-date').value;
        const isCustomQuery = startDate && endDate && 
            (startDate !== new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] || 
             endDate !== new Date().toISOString().split('T')[0]);
        
        // 并行获取所有数据
        const [overallStats, historyData, userData, detailedData] = await Promise.all([
            fetchOverallStats(),
            fetchHistoryStats(),
            fetchUserStats(startDate, endDate, isCustomQuery),
            fetchDetailedData(startDate, endDate)
        ]);
        
        // 创建趋势图表（使用防抖）
        if (historyData && historyData.length > 0) {
            debouncedChartRender(historyData);
        }
        
        // 设置分页数据
        setPaginationData(detailedData);
        
        // 更新最后更新时间
        document.getElementById('last-update').textContent = `最后更新: ${new Date().toLocaleString('zh-CN')}`;
        
    } catch (error) {
        console.error('刷新数据失败:', error);
        alert('刷新数据失败，请检查网络连接');
    } finally {
        hideLoading();
    }
}

// 启动自动刷新
function startAutoRefresh() {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
    }
    if (countdownInterval) {
        clearInterval(countdownInterval);
    }
    
    countdownSeconds = CONFIG.COUNTDOWN_SECONDS;
    updateCountdown();
    
    autoRefreshInterval = setInterval(() => {
        if (document.getElementById('auto-refresh').checked) {
            refreshData();
            countdownSeconds = CONFIG.COUNTDOWN_SECONDS;
        }
    }, CONFIG.AUTO_REFRESH_INTERVAL);
    
    countdownInterval = setInterval(() => {
        if (document.getElementById('auto-refresh').checked) {
            countdownSeconds--;
            updateCountdown();
            if (countdownSeconds <= 0) {
                countdownSeconds = CONFIG.COUNTDOWN_SECONDS;
            }
        }
    }, 1000);
}

// 停止自动刷新
function stopAutoRefresh() {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
        autoRefreshInterval = null;
    }
    if (countdownInterval) {
        clearInterval(countdownInterval);
        countdownInterval = null;
    }
    document.getElementById('refresh-countdown').textContent = '已停止';
}

// 更新倒计时显示
function updateCountdown() {
    document.getElementById('refresh-countdown').textContent = `${countdownSeconds}s`;
}

// 绑定刷新相关事件
function bindRefreshEvents() {
    // 使用防抖的刷新按钮
    const refreshBtn = document.querySelector('button[onclick="refreshData()"]');
    if (refreshBtn) {
        refreshBtn.onclick = function(e) {
            e.preventDefault();
            debouncedRefresh();
        };
    }
    
    // 自动刷新开关事件
    document.getElementById('auto-refresh').addEventListener('change', function() {
        if (this.checked) {
            startAutoRefresh();
        } else {
            stopAutoRefresh();
        }
    });
}

// 初始化刷新功能
function initRefresh() {
    // 设置默认日期范围（最近7天）
    const defaultRange = getDefaultDateRange();
    
    document.getElementById('end-date').value = defaultRange.endDate;
    document.getElementById('start-date').value = defaultRange.startDate;
    
    // 初始化当前查询期间显示
    updateCurrentPeriodDisplay(defaultRange.startDate, defaultRange.endDate, false);
    
    // 检查用户登录状态
    checkLoginStatus();
    
    // 初始刷新数据
    refreshData();
    
    // 启动自动刷新
    startAutoRefresh();
}

// 导出刷新函数
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        refreshData,
        startAutoRefresh,
        stopAutoRefresh,
        updateCountdown,
        bindRefreshEvents,
        initRefresh
    };
}

// 暴露到全局作用域（用于浏览器环境）
if (typeof window !== 'undefined') {
    window.refreshData = refreshData;
    window.startAutoRefresh = startAutoRefresh;
    window.stopAutoRefresh = stopAutoRefresh;
    window.updateCountdown = updateCountdown;
    window.bindRefreshEvents = bindRefreshEvents;
    window.initRefresh = initRefresh;
}
