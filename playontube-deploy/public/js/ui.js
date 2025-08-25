// UI管理模块

// 更新当前查询期间显示
function updateCurrentPeriodDisplay(startDate = null, endDate = null, isCustomQuery = false) {
    const periodText = document.getElementById('current-period-text');
    const periodDisplay = document.getElementById('current-period-display');
    const statusBadge = periodDisplay.querySelector('.text-xs');
    
    if (startDate && endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        const daysDiff = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
        
        periodText.textContent = `${start.toLocaleDateString('zh-CN')} 至 ${end.toLocaleDateString('zh-CN')} (${daysDiff}天)`;
        
        if (isCustomQuery) {
            statusBadge.textContent = '自定义查询';
            statusBadge.className = 'text-xs text-green-600 bg-green-200 px-2 py-1 rounded-full';
            periodDisplay.className = 'mt-3 p-2 bg-green-100 rounded-md border border-green-200';
        } else {
            statusBadge.textContent = '默认查询';
            statusBadge.className = 'text-xs text-blue-600 bg-blue-200 px-2 py-1 rounded-full';
            periodDisplay.className = 'mt-3 p-2 bg-blue-100 rounded-md border border-blue-200';
        }
    } else {
        periodText.textContent = '最近7天';
        statusBadge.textContent = '默认查询';
        statusBadge.className = 'text-xs text-blue-600 bg-blue-200 px-2 py-1 rounded-full';
        periodDisplay.className = 'mt-3 p-2 bg-blue-100 rounded-md border border-blue-200';
    }
}

// 快速日期范围选择
function setQuickDateRange(range) {
    const dateRange = getQuickDateRange(range);
    if (!dateRange) return;
    
    // 设置日期输入框
    document.getElementById('start-date').value = dateRange.startDate;
    document.getElementById('end-date').value = dateRange.endDate;
    
    // 显示加载状态
    const userStatsDiv = document.getElementById('user-stats');
    userStatsDiv.innerHTML = `
        <div class="flex items-center justify-center py-8">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
            <span class="text-gray-600">正在搜索数据...</span>
        </div>
    `;
    
    // 执行搜索
    fetchUserStats(dateRange.startDate, dateRange.endDate, true);
}

// 显示用户详情
async function showUserDetails(username) {
    const startDate = document.getElementById('start-date').value;
    const endDate = document.getElementById('end-date').value;
    
    try {
        const result = await fetchUserDetails(username, startDate, endDate);
        
        if (!result.success) {
            alert('获取用户详情失败');
            return;
        }
        
        const data = result.data;
        
        // 计算显示的总数（基于当前查询的数据）
        const displayTotalVideos = data.data.reduce((sum, day) => sum + (parseInt(day.daily_videos) || 0), 0);
        const displayTotalAds = data.data.reduce((sum, day) => sum + (parseInt(day.daily_ads) || 0), 0);
        
        // 创建用户详情弹窗
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
        modal.innerHTML = `
            <div class="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
                <div class="flex justify-between items-center mb-4">
                    <h3 class="text-lg font-semibold text-gray-900">用户详情: ${data.username}</h3>
                    <button onclick="this.closest('.fixed').remove()" class="text-gray-500 hover:text-gray-700">
                        <i class="fas fa-times text-xl"></i>
                    </button>
                </div>
                
                <div class="mb-4 p-4 bg-blue-50 rounded-lg">
                    <div class="grid grid-cols-2 gap-4">
                        <div class="text-center">
                            <p class="text-sm text-gray-600">查询期间总视频播放</p>
                            <p class="text-2xl font-bold text-blue-600">${formatNumber(displayTotalVideos)}</p>
                        </div>
                        <div class="text-center">
                            <p class="text-sm text-gray-600">查询期间总广告观看</p>
                            <p class="text-2xl font-bold text-green-600">${formatNumber(displayTotalAds)}</p>
                        </div>
                        <div class="text-center">
                            <p class="text-sm text-gray-600">总会话数</p>
                            <p class="text-2xl font-bold text-purple-600">${formatNumber(data.total_sessions)}</p>
                        </div>
                        <div class="text-center">
                            <p class="text-sm text-gray-600">查询时间范围</p>
                            <p class="text-sm font-medium text-gray-800">${data.start_date || '最近30天'} - ${data.end_date || '今天'}</p>
                        </div>
                    </div>
                </div>
                
                <div class="space-y-2">
                    <h4 class="font-medium text-gray-900">每日统计:</h4>
                    ${data.data.map(day => `
                        <div class="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                            <div>
                                <p class="font-medium text-gray-900">${formatDate(day.date)}</p>
                                <p class="text-sm text-gray-600">会话数: ${day.sessions}</p>
                            </div>
                            <div class="text-right">
                                <div class="flex items-center space-x-4">
                                    <span class="text-sm text-blue-600">${formatNumber(day.daily_videos)} 视频</span>
                                    <span class="text-sm text-green-600">${formatNumber(day.daily_ads)} 广告</span>
                                </div>
                                <p class="text-xs text-gray-500">最后活动: ${formatTime(day.last_activity)}</p>
                            </div>
                        </div>
                    `).join('')}
                </div>
                
                <div class="mt-4 p-3 bg-yellow-50 rounded-lg">
                    <p class="text-sm text-gray-600">
                        <i class="fas fa-info-circle mr-1"></i>
                        注意：以上数据仅显示查询时间范围内的统计。如需查看全部历史数据，请选择更大的日期范围。
                    </p>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // 点击背景关闭弹窗
        modal.addEventListener('click', function(e) {
            if (e.target === modal) {
                modal.remove();
            }
        });
        
    } catch (error) {
        console.error('获取用户详情失败:', error);
        alert('获取用户详情失败');
    }
}

// 搜索用户详情功能
function searchUserDetails() {
    const startDate = document.getElementById('start-date').value;
    const endDate = document.getElementById('end-date').value;
    
    const validation = validateDateRange(startDate, endDate);
    if (!validation.valid) {
        alert(validation.message);
        return;
    }
    
    // 显示搜索弹窗
    const modal = document.createElement('div');
    modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    modal.innerHTML = `
        <div class="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <div class="flex justify-between items-center mb-4">
                <h3 class="text-lg font-semibold text-gray-900">搜索用户详情</h3>
                <button onclick="this.closest('.fixed').remove()" class="text-gray-500 hover:text-gray-700">
                    <i class="fas fa-times text-xl"></i>
                </button>
            </div>
            
            <div class="space-y-4">
                <div>
                    <label class="block text-sm font-medium text-gray-700 mb-2">用户名或邮箱</label>
                    <input type="text" id="search-username" class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="输入用户名或邮箱">
                </div>
                
                <div class="bg-blue-50 p-3 rounded-lg">
                    <p class="text-sm text-blue-800">
                        <i class="fas fa-info-circle mr-1"></i>
                        将搜索指定用户在 ${startDate} 至 ${endDate} 期间的统计数据
                    </p>
                </div>
                
                <div class="flex justify-end space-x-3">
                    <button onclick="this.closest('.fixed').remove()" class="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50">
                        取消
                    </button>
                    <button onclick="executeUserSearch()" class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
                        <i class="fas fa-search mr-1"></i>搜索
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // 点击背景关闭弹窗
    modal.addEventListener('click', function(e) {
        if (e.target === modal) {
            modal.remove();
        }
    });
    
    // 回车键搜索
    document.getElementById('search-username').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            executeUserSearch();
        }
    });
}

// 执行用户搜索
async function executeUserSearch() {
    const username = document.getElementById('search-username').value.trim();
    if (!username) {
        alert('请输入用户名或邮箱');
        return;
    }
    
    // 关闭搜索弹窗
    document.querySelector('.fixed').remove();
    
    // 显示加载状态
    const loadingModal = document.createElement('div');
    loadingModal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
    loadingModal.innerHTML = `
        <div class="bg-white rounded-lg p-6 flex items-center space-x-3">
            <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            <span class="text-gray-700">正在搜索用户数据...</span>
        </div>
    `;
    document.body.appendChild(loadingModal);
    
    try {
        await showUserDetails(username);
    } catch (error) {
        console.error('搜索用户失败:', error);
        alert('搜索用户失败，请检查用户名或邮箱是否正确');
    } finally {
        loadingModal.remove();
    }
}

// 绑定UI相关事件
function bindUIEvents() {
    // 搜索用户详情按钮
    document.getElementById('search-user-details').addEventListener('click', searchUserDetails);
    
    // 日期输入框回车事件
    document.getElementById('start-date').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            document.getElementById('filter-stats').click();
        }
    });
    
    document.getElementById('end-date').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            document.getElementById('filter-stats').click();
        }
    });
    
    // 日期筛选事件
    document.getElementById('filter-stats').addEventListener('click', function() {
        const startDate = document.getElementById('start-date').value;
        const endDate = document.getElementById('end-date').value;
        
        const validation = validateDateRange(startDate, endDate);
        if (!validation.valid) {
            alert(validation.message);
            return;
        }
        
        // 显示加载状态
        const userStatsDiv = document.getElementById('user-stats');
        userStatsDiv.innerHTML = `
            <div class="flex items-center justify-center py-8">
                <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
                <span class="text-gray-600">正在搜索数据...</span>
            </div>
        `;
        
        fetchUserStats(startDate, endDate, true);
    });
    
    // 重置日期筛选
    document.getElementById('reset-stats').addEventListener('click', function() {
        const defaultRange = getDefaultDateRange();
        
        document.getElementById('end-date').value = defaultRange.endDate;
        document.getElementById('start-date').value = defaultRange.startDate;
        
        // 显示加载状态
        const userStatsDiv = document.getElementById('user-stats');
        userStatsDiv.innerHTML = `
            <div class="flex items-center justify-center py-8">
                <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
                <span class="text-gray-600">正在重置数据...</span>
            </div>
        `;
        
        fetchUserStats(defaultRange.startDate, defaultRange.endDate, false);
    });
}

// 导出UI函数
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        updateCurrentPeriodDisplay,
        setQuickDateRange,
        showUserDetails,
        searchUserDetails,
        executeUserSearch,
        bindUIEvents
    };
}

// 暴露到全局作用域（用于浏览器环境）
if (typeof window !== 'undefined') {
    window.updateCurrentPeriodDisplay = updateCurrentPeriodDisplay;
    window.setQuickDateRange = setQuickDateRange;
    window.showUserDetails = showUserDetails;
    window.searchUserDetails = searchUserDetails;
    window.executeUserSearch = executeUserSearch;
    window.bindUIEvents = bindUIEvents;
}
