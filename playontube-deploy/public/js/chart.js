// 图表管理模块

// 图表实例
let trendChart = null;
let lastChartData = null;

// 创建趋势图表
function createTrendChart(data) {
    // 限制数据量，只显示最近7天
    const recentData = data.slice(0, CONFIG.CHART_MAX_DATA_POINTS).reverse();
    const labels = recentData.map(item => formatDate(item.date));
    const videoData = recentData.map(item => item.daily_videos || 0);
    const adData = recentData.map(item => item.daily_ads || 0);
    
    // 检查数据是否真的变化了
    const currentData = JSON.stringify({ labels, videoData, adData });
    if (lastChartData === currentData && trendChart) {
        return; // 数据没有变化，不需要重新渲染
    }
    lastChartData = currentData;
    
    const ctx = document.getElementById('trendChart').getContext('2d');
    
    if (trendChart) {
        trendChart.destroy();
    }
    
    trendChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: '视频播放',
                    data: videoData,
                    borderColor: 'rgb(59, 130, 246)',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    tension: 0.2,
                    pointRadius: 3,
                    pointHoverRadius: 5,
                    borderWidth: 2,
                    fill: false
                },
                {
                    label: '广告观看',
                    data: adData,
                    borderColor: 'rgb(34, 197, 94)',
                    backgroundColor: 'rgba(34, 197, 94, 0.1)',
                    tension: 0.2,
                    pointRadius: 3,
                    pointHoverRadius: 5,
                    borderWidth: 2,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: CONFIG.CHART_ANIMATION_DURATION,
                easing: 'easeOutQuart'
            },
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        usePointStyle: true,
                        padding: 10
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        maxTicksLimit: 6,
                        callback: function(value) {
                            return value.toLocaleString();
                        }
                    },
                    grid: {
                        color: 'rgba(0,0,0,0.05)'
                    }
                },
                x: {
                    ticks: {
                        maxTicksLimit: 7,
                        maxRotation: 0
                    },
                    grid: {
                        color: 'rgba(0,0,0,0.05)'
                    }
                }
            },
            interaction: {
                intersect: false,
                mode: 'index'
            },
            elements: {
                point: {
                    hoverRadius: 5
                }
            }
        }
    });
    
    // 隐藏图表加载动画
    const chartLoading = document.getElementById('chart-loading');
    if (chartLoading) {
        chartLoading.style.display = 'none';
    }
}

// 更新图表数据
function updateChart(data) {
    if (data && data.length > 0) {
        createTrendChart(data);
    }
}

// 销毁图表
function destroyChart() {
    if (trendChart) {
        trendChart.destroy();
        trendChart = null;
    }
    lastChartData = null;
}

// 重置图表
function resetChart() {
    destroyChart();
    const chartLoading = document.getElementById('chart-loading');
    if (chartLoading) {
        chartLoading.style.display = 'flex';
    }
}

// 导出图表函数
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        createTrendChart,
        updateChart,
        destroyChart,
        resetChart
    };
}

// 暴露到全局作用域（用于浏览器环境）
if (typeof window !== 'undefined') {
    window.createTrendChart = createTrendChart;
    window.updateChart = updateChart;
    window.destroyChart = destroyChart;
    window.resetChart = resetChart;
}
