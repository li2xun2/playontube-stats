// API服务模块

// 获取今日统计
async function fetchTodayStats() {
    try {
        const response = await fetch(`${CONFIG.API_BASE}/stats/today`);
        const data = await response.json();
        
        document.getElementById('today-videos').textContent = formatNumber(data.total_today_videos || 0);
        document.getElementById('today-ads').textContent = formatNumber(data.total_today_ads || 0);
        
        return data;
    } catch (error) {
        console.error('获取今日统计失败:', error);
        return null;
    }
}

// 获取总体统计（所有用户的最大值之和）
async function fetchOverallStats() {
    try {
        const response = await fetch(`${CONFIG.API_BASE}/stats/overall`);
        const data = await response.json();
        
        // 更新总播放量和总广告量
        document.getElementById('total-videos').textContent = formatNumber(data.total_videos || 0);
        document.getElementById('total-ads').textContent = formatNumber(data.total_ads || 0);
        
        // 更新今日增量
        document.getElementById('today-videos').textContent = formatNumber(data.today_videos_increment || 0);
        document.getElementById('today-ads').textContent = formatNumber(data.today_ads_increment || 0);
        
        console.log('总体统计数据:', data);
        
        return data;
    } catch (error) {
        console.error('获取总体统计失败:', error);
        return null;
    }
}

// 获取历史统计
async function fetchHistoryStats() {
    try {
        const response = await fetch(`${CONFIG.API_BASE}/stats/summary`);
        const data = await response.json();
        
        return data.data;
    } catch (error) {
        console.error('获取历史统计失败:', error);
        return [];
    }
}

// 获取用户统计
async function fetchUserStats(startDate = null, endDate = null, isCustomQuery = false) {
    try {
        let url = `${CONFIG.API_BASE}/stats/users`;
        const params = new URLSearchParams();
        
        if (startDate && endDate) {
            params.append('start_date', startDate);
            params.append('end_date', endDate);
            url += `?${params.toString()}`;
        }
        
        const response = await fetch(url);
        const data = await response.json();
        
        console.log('用户统计数据:', data);
        
        // 更新当前查询期间显示
        updateCurrentPeriodDisplay(startDate, endDate, isCustomQuery);
        
        const userStatsDiv = document.getElementById('user-stats');
        if (data.data && data.data.length > 0) {
            userStatsDiv.innerHTML = data.data.map(user => `
                <div class="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer" onclick="showUserDetails('${user.user_username || user.user_email}')">
                    <div>
                        <p class="font-medium text-gray-900">${user.user_display_name || user.user_username || '未知用户'}</p>
                        <p class="text-sm text-gray-600">${user.user_email || '无邮箱'}</p>
                    </div>
                    <div class="text-right">
                        <div class="flex flex-col items-end space-y-1">
                            <div class="flex items-center space-x-4">
                                <span class="text-xs text-gray-500">期间:</span>
                                <span class="text-sm font-medium text-blue-600">${formatNumber(user.today_videos || 0)} 视频</span>
                                <span class="text-sm font-medium text-green-600">${formatNumber(user.today_ads || 0)} 广告</span>
                            </div>
                            <div class="flex items-center space-x-4">
                                <span class="text-xs text-gray-500">累计:</span>
                                <span class="text-sm font-medium text-purple-600">${formatNumber(user.total_videos || 0)} 视频</span>
                                <span class="text-sm font-medium text-orange-600">${formatNumber(user.total_ads || 0)} 广告</span>
                            </div>
                        </div>
                    </div>
                </div>
            `).join('');
        } else {
            userStatsDiv.innerHTML = '<p class="text-gray-500 text-center py-4">暂无用户数据</p>';
        }
        
        return data.data;
    } catch (error) {
        console.error('获取用户统计失败:', error);
        return [];
    }
}

// 获取详细数据
async function fetchDetailedData(startDate = null, endDate = null) {
    try {
        let url = `${CONFIG.API_BASE}/stats?limit=1000`;
        const params = new URLSearchParams();
        
        if (startDate && endDate) {
            params.append('start_date', startDate);
            params.append('end_date', endDate);
            url += `&${params.toString()}`;
        }
        
        const response = await fetch(url);
        const data = await response.json();
        
        console.log('详细数据API响应:', data);
        
        return data.data || [];
    } catch (error) {
        console.error('获取详细数据失败:', error);
        return [];
    }
}

// 用户登录
async function loginUser(identifier, password) {
    try {
        const response = await fetch(`${CONFIG.API_BASE}/users/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                identifier,
                password
            })
        });
        
        if (response.ok) {
            const result = await response.json();
            return { success: true, data: result.data };
        } else {
            const error = await response.json();
            return { success: false, error: error.error || '登录失败' };
        }
    } catch (error) {
        console.error('登录失败:', error);
        return { success: false, error: '登录失败，请稍后重试' };
    }
}

// 获取用户信息
async function getUserInfo(userId) {
    try {
        const response = await fetch(`${CONFIG.API_BASE}/users/${userId}`);
        if (response.ok) {
            const userData = await response.json();
            return { success: true, data: userData.data };
        } else {
            return { success: false, error: '获取用户信息失败' };
        }
    } catch (error) {
        console.error('获取用户信息失败:', error);
        return { success: false, error: '获取用户信息失败' };
    }
}

// 保存邮件设置
async function saveEmailSettings(userId, notificationEmail, emailNotificationsEnabled) {
    try {
        const response = await fetch(`${CONFIG.API_BASE}/email/settings`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                user_id: userId,
                notification_email: notificationEmail,
                email_notifications_enabled: emailNotificationsEnabled
            })
        });
        
        if (response.ok) {
            return { success: true };
        } else {
            const error = await response.json();
            return { success: false, error: error.error || '保存失败' };
        }
    } catch (error) {
        console.error('保存邮件设置失败:', error);
        return { success: false, error: '保存失败，请稍后重试' };
    }
}

// 发送测试邮件
async function sendTestEmail(email) {
    try {
        const response = await fetch(`${CONFIG.API_BASE}/email/test`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: email
            })
        });
        
        if (response.ok) {
            return { success: true };
        } else {
            const error = await response.json();
            return { success: false, error: error.error || '发送失败' };
        }
    } catch (error) {
        console.error('发送测试邮件失败:', error);
        return { success: false, error: '发送失败，请稍后重试' };
    }
}

// 修改密码
async function changeUserPassword(userId, oldPassword, newPassword) {
    try {
        const response = await fetch(`${CONFIG.API_BASE}/users/change-password`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                user_id: userId,
                old_password: oldPassword,
                new_password: newPassword
            })
        });
        
        if (response.ok) {
            return { success: true };
        } else {
            const error = await response.json();
            return { success: false, error: error.error || '密码修改失败' };
        }
    } catch (error) {
        console.error('修改密码失败:', error);
        return { success: false, error: '修改失败，请稍后重试' };
    }
}

// 获取用户详情
async function fetchUserDetails(username, startDate = null, endDate = null) {
    try {
        let url = `${CONFIG.API_BASE}/stats/user/${encodeURIComponent(username)}`;
        const params = new URLSearchParams();
        
        if (startDate && endDate) {
            params.append('start_date', startDate);
            params.append('end_date', endDate);
            url += `?${params.toString()}`;
        }
        
        const response = await fetch(url);
        const data = await response.json();
        
        return { success: true, data: data };
    } catch (error) {
        console.error('获取用户详情失败:', error);
        return { success: false, error: '获取用户详情失败' };
    }
}

// 导出API函数
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        fetchTodayStats,
        fetchOverallStats,
        fetchHistoryStats,
        fetchUserStats,
        fetchDetailedData,
        loginUser,
        getUserInfo,
        saveEmailSettings,
        sendTestEmail,
        changeUserPassword,
        fetchUserDetails
    };
}

// 暴露到全局作用域（用于浏览器环境）
if (typeof window !== 'undefined') {
    window.fetchTodayStats = fetchTodayStats;
    window.fetchOverallStats = fetchOverallStats;
    window.fetchHistoryStats = fetchHistoryStats;
    window.fetchUserStats = fetchUserStats;
    window.fetchDetailedData = fetchDetailedData;
    window.loginUser = loginUser;
    window.getUserInfo = getUserInfo;
    window.saveEmailSettings = saveEmailSettings;
    window.sendTestEmail = sendTestEmail;
    window.changeUserPassword = changeUserPassword;
    window.fetchUserDetails = fetchUserDetails;
}
