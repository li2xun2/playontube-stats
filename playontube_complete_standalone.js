// ==UserScript==
// @name         PlayOnTube 播放列表循环到开头（完整版 - 支持数据上传、用户信息、统计管理）
// @namespace    http://tampermonkey.net/
// @version      3.0
// @description  在 PlayOnTube 的播放列表结束时跳转到第一个视频，自动跳过广告，恢复暂停，模拟用户点击，支持后台播放，每视频最多播放5分钟，显示持久计数器面板，支持今日统计、登录检测提醒、数据上传功能和用户信息获取
// @author       Grok
// @match        *://*.playontube.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @require      https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js
// ==/UserScript==

(function() {
    'use strict';

    // ==================== 数据库管理模块 ====================
    class DatabaseManager {
        constructor() {
            this.apiUrl = 'http://117.72.214.35/api'; // 云服务器API地址，nginx反向代理到3000端口
            this.isConnected = false;
            this.retryCount = 0;
            this.maxRetries = 3;
        }
        
        // 连接到数据库
        async connect() {
            try {
                // 测试连接
                const response = await this.makeRequest('GET', '/health');
                this.isConnected = response.status === 'ok';
                return this.isConnected;
            } catch (error) {
                console.error('数据库连接失败:', error);
                this.isConnected = false;
                return false;
            }
        }
        

        
        // 上传统计数据
        async uploadStats(stats) {
            if (!this.isConnected) {
                const connected = await this.connect();
                if (!connected) {
                    this.savePendingData(stats);
                    return false;
                }
            }
            
            try {
                const response = await this.makeRequest('POST', '/stats', stats);
                this.retryCount = 0; // 重置重试计数
                return true;
            } catch (error) {
                console.error('数据上传失败:', error);
                
                // 检查错误类型并处理
                const errorMessage = error.message || error.toString() || '';
                const isNetworkError = errorMessage.includes('网络连接失败') || 
                                     errorMessage.includes('请求超时') || 
                                     errorMessage.includes('状态码: 0') ||
                                     errorMessage.includes('Failed to fetch') ||
                                     errorMessage.includes('NetworkError');
                
                if (isNetworkError) {
                    this.savePendingData(stats);
                    this.retryUpload(stats);
                }
                
                return false;
            }
        }
        
        // 重试上传
        async retryUpload(stats) {
            if (this.retryCount < this.maxRetries) {
                this.retryCount++;
                setTimeout(() => {
                    this.uploadStats(stats);
                }, 5000 * this.retryCount); // 递增延迟
            } else {
                console.error('达到最大重试次数，放弃上传');
                this.retryCount = 0;
            }
        }
        
        // 获取统计数据
        async getStats(date = null) {
            try {
                const url = date ? `/stats?date=${date}` : '/stats';
                const response = await this.makeRequest('GET', url);
                return response;
            } catch (error) {
                console.error('获取统计数据失败:', error);
                return null;
            }
        }
        
        // 通用请求方法
        async makeRequest(method, endpoint, data = null) {
            return new Promise(async (resolve, reject) => {
                const url = `${this.apiUrl}${endpoint}`;
                
                // 构建请求头
                const headers = {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'User-Agent': navigator.userAgent,
                    'Origin': window.location.origin,
                    'Access-Control-Request-Method': method,
                    'Access-Control-Request-Headers': 'Content-Type, Accept'
                };
                
                // 备用 fetch 请求方法
                const tryFetchFallback = async () => {
                    try {
                        const fetchOptions = {
                            method: method,
                            headers: {
                                'Content-Type': 'application/json',
                                'Accept': 'application/json'
                            },
                            mode: 'cors',
                            cache: 'no-cache'
                        };
                        
                        if (data) {
                            fetchOptions.body = JSON.stringify(data);
                        }
                        
                        const response = await fetch(url, fetchOptions);
                        
                        if (!response.ok) {
                            throw new Error(`HTTP错误: ${response.status} ${response.statusText}`);
                        }
                        
                        const result = await response.json();
                        resolve(result);
                    } catch (error) {
                        console.error('fetch 备用方案也失败:', error);
                        reject(error);
                    }
                };
                
                // 使用油猴的 GM_xmlhttpRequest
                GM_xmlhttpRequest({
                    method: method,
                    url: url,
                    headers: headers,
                    data: data ? JSON.stringify(data) : null,
                    timeout: 15000, // 增加超时时间到15秒
                    anonymous: true, // 匿名请求，避免发送 cookies
                    onload: function(response) {
                        // 检查响应状态
                        if (response.status === 0) {
                            reject(new Error('CORS或网络连接失败，状态码: 0'));
                            return;
                        }
                        
                        if (response.status >= 400) {
                            reject(new Error(`HTTP错误: ${response.status} ${response.statusText}`));
                            return;
                        }
                        
                        try {
                            const result = JSON.parse(response.responseText);
                            resolve(result);
                        } catch (error) {
                            console.error('解析响应JSON失败:', error, response.responseText);
                            reject(new Error('响应格式错误'));
                        }
                    },
                    onerror: function(error) {
                        // 如果 GM_xmlhttpRequest 失败，尝试使用 fetch 作为备用方案
                        tryFetchFallback();
                    },
                    ontimeout: function() {
                        reject(new Error('请求超时'));
                    }
                });
            });
        }
        
        // 批量上传本地存储的数据
        async uploadLocalData() {
            try {
                const localData = this.getLocalData();
                if (localData.length > 0) {
                    const response = await this.makeRequest('POST', '/stats/batch', localData);
                    return true;
                }
            } catch (error) {
                console.error('批量数据上传失败:', error);
            }
            return false;
        }
        
        // 获取本地存储的待上传数据
        getLocalData() {
            const data = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key.startsWith('pending_upload_')) {
                    try {
                        const value = JSON.parse(localStorage.getItem(key));
                        data.push(value);
                    } catch (error) {
                        console.error('解析本地数据失败:', error);
                    }
                }
            }
            return data;
        }
        
        // 清除已上传的本地数据
        clearLocalData() {
            const keysToRemove = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key.startsWith('pending_upload_')) {
                    keysToRemove.push(key);
                }
            }
            keysToRemove.forEach(key => localStorage.removeItem(key));
        }
        
        // 保存待上传的数据到本地
        savePendingData(data) {
            const key = `pending_upload_${Date.now()}`;
            localStorage.setItem(key, JSON.stringify(data));
        }
    }

    // ==================== 统计管理模块 ====================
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

    // ==================== 主程序开始 ====================
    
    // 数据库管理器实例
    const dbManager = new DatabaseManager();
    const statsManager = new StatsManager();
    
    // 网络状态检测
    let isOnline = navigator.onLine;
    
    // 监听网络状态变化
    window.addEventListener('online', () => {
        isOnline = true;
        // 网络恢复时尝试上传本地数据（仅限已登录用户）
        if (userInfo.isLoggedIn && (userInfo.username || userInfo.email)) {
            dbManager.uploadLocalData();
        }
    });
    
    window.addEventListener('offline', () => {
        isOnline = false;
    });

    // Initialize configuration
    let videoPlayCount = parseInt(localStorage.getItem('videoPlayCount')) || 0;
    let adWatchedCount = parseInt(localStorage.getItem('adWatchedCount')) || 0;
    
    // 今日统计相关
    const today = new Date().toDateString();
    let todayVideoPlayCount = parseInt(localStorage.getItem(`todayVideoPlayCount_${today}`)) || 0;
    let todayAdWatchedCount = parseInt(localStorage.getItem(`todayAdWatchedCount_${today}`)) || 0;
    
    let FIRST_VIDEO_URL = localStorage.getItem('firstVideoUrl') || 'https://www.playontube.com/play/14704/dasdsa-?list=96788music&index=1';
    let LAST_VIDEO_INDEX = parseInt(localStorage.getItem('lastVideoIndex')) || 19;
    const MAX_PLAY_TIME = 300000; // 5 minutes
    const CLICK_INTERVAL = 30000; // Simulate click every 30 seconds
    const PAUSE_RETRY_INTERVAL = 1000; // Retry play every 1 second
    const MAX_PAUSE_RETRIES = 5; // Max pause retries
    // Playback rate default 1.25x
    const storedRate = parseFloat(localStorage.getItem('playbackRate'));
    let DESIRED_PLAYBACK_RATE = !isNaN(storedRate) ? storedRate : 1.25;

    // Ad handling flags per video
    let adSkippedThisVideo = false;
    let adCountedThisVideo = false;
    let adWatcherActive = false; // 防止重复开启广告轮询
    
    // 登录检测相关
    let loginReminderShown = false;
    
    // 用户信息相关
    let userInfo = {
        username: '',
        email: '',
        displayName: '',
        isLoggedIn: false,
        lastUpdated: null
    };
    
    // 获取用户信息
    function getUserInfo() {
        const userInfoElement = document.querySelector('.user-info');
        if (!userInfoElement) {
            userInfo.isLoggedIn = false;
            return userInfo;
        }
        
        try {
            // 获取用户名
            const usernameElement = userInfoElement.querySelector('.username');
            const username = usernameElement ? usernameElement.textContent.trim() : '';
            
            // 获取邮箱
            const emailElements = userInfoElement.querySelectorAll('.username');
            let email = '';
            for (let element of emailElements) {
                const text = element.textContent.trim();
                if (text.includes('@') && text.includes('.')) {
                    email = text;
                    break;
                }
            }
            
            // 获取显示名称
            const displayNameElement = userInfoElement.querySelector('.title');
            const displayName = displayNameElement ? displayNameElement.textContent.trim() : '';
            
            // 验证用户信息是否有效
            const hasValidInfo = username || email || displayName;
            
            // 更新用户信息
            userInfo = {
                username: username,
                email: email,
                displayName: displayName,
                isLoggedIn: Boolean(hasValidInfo), // 强制转换为布尔值
                lastUpdated: new Date().toISOString()
            };
            
            // 保存到本地存储
            localStorage.setItem('playontube_user_info', JSON.stringify(userInfo));
            
            return userInfo;
        } catch (error) {
            console.error('获取用户信息失败:', error);
            userInfo.isLoggedIn = false;
            return userInfo;
        }
    }
    
    // 加载用户信息
    function loadUserInfo() {
        try {
            const savedUserInfo = localStorage.getItem('playontube_user_info');
            if (savedUserInfo) {
                userInfo = JSON.parse(savedUserInfo);
                // 验证加载的用户信息是否有效
                const hasValidInfo = userInfo.username || userInfo.email || userInfo.displayName;
                userInfo.isLoggedIn = Boolean(hasValidInfo); // 强制转换为布尔值
            }
        } catch (error) {
            console.error('加载用户信息失败:', error);
            userInfo.isLoggedIn = false;
        }
    }
    
    // 初始化数据库连接
    async function initializeDatabase() {
        // 严格检查用户登录状态，未登录用户不允许连接数据库
        if (!userInfo.isLoggedIn) {
            console.log('用户未登录，拒绝初始化数据库连接');
            return;
        }
        
        // 验证用户信息是否有效
        if (!userInfo.username && !userInfo.email) {
            console.log('用户信息无效，拒绝初始化数据库连接');
            return;
        }
        
        try {
            await dbManager.connect();
        } catch (error) {
            console.error('数据库连接失败:', error);
        }
    }
    
    // 上传统计数据到数据库
    async function uploadStatsToDatabase(sessionDuration = 0) {
        // 严格检查用户登录状态，未登录用户不允许上传任何数据
        if (!userInfo.isLoggedIn) {
            console.log('用户未登录，拒绝上传统计数据');
            return;
        }
        
        // 验证用户信息是否有效
        if (!userInfo.username && !userInfo.email) {
            console.log('用户信息无效，拒绝上传统计数据');
            return;
        }
        
        // 检查网络状态
        if (!isOnline) {
            console.log('网络离线，拒绝上传统计数据');
            return;
        }
        
        try {
            // 确保获取最新的用户信息
            getUserInfo();
            
            const stats = {
                total_videos: videoPlayCount,
                total_ads: adWatchedCount,
                today_videos: todayVideoPlayCount,
                today_ads: todayAdWatchedCount,
                date: today,
                timestamp: new Date().toISOString(),
                user_agent: navigator.userAgent,
                url: window.location.href,
                session_duration: sessionDuration, // 会话时长（毫秒）
                // 用户信息
                user_username: userInfo.username,
                user_email: userInfo.email,
                user_display_name: userInfo.displayName,
                user_is_logged_in: Boolean(userInfo.isLoggedIn === true), // 强制转换为布尔值，确保只有true才是true
                user_last_updated: userInfo.lastUpdated
            };
            
            // 详细打印上传的数据
            console.log('=== 前端准备上传的数据 ===');
            console.log('用户信息:', {
                username: userInfo.username,
                email: userInfo.email,
                displayName: userInfo.displayName,
                isLoggedIn: userInfo.isLoggedIn
            });
            console.log('统计数据:', {
                total_videos: videoPlayCount,
                total_ads: adWatchedCount,
                today_videos: todayVideoPlayCount,
                today_ads: todayAdWatchedCount,
                date: today,
                session_duration: sessionDuration
            });
            console.log('完整上传数据:', JSON.stringify(stats, null, 2));
            console.log('=== 数据上传开始 ===');
            
            const success = await dbManager.uploadStats(stats);
            if (success) {
                console.log('✅ 数据上传成功');
            } else {
                console.log('❌ 数据上传失败');
            }
        } catch (error) {
            console.error('统计数据上传失败:', error);
        }
    }
    
    // 发送超时通知邮件
    async function sendTimeoutNotification(errorDetails) {
        try {
            // 确保获取最新的用户信息
            getUserInfo();
            
            const notificationData = {
                user_username: userInfo.username,
                user_email: userInfo.email,
                user_display_name: userInfo.displayName,
                error_details: errorDetails,
                timestamp: new Date().toISOString()
            };
            
            console.log('发送超时通知:', notificationData);
            
            const response = await dbManager.makeRequest('POST', '/notification/timeout', notificationData);
            
            if (response.success) {
                console.log('✅ 超时通知邮件发送成功');
            } else {
                console.log('❌ 超时通知邮件发送失败');
            }
        } catch (error) {
            console.error('发送超时通知失败:', error);
        }
    }
    
    // 检测网站超时
    async function detectWebsiteTimeout() {
        try {
            // 检查当前页面是否出现超时错误
            const pageText = document.body.textContent || '';
            const hasTimeoutError = pageText.includes('ERR_TIMED_OUT') || 
                                  pageText.includes('响应时间太长') || 
                                  pageText.includes('无法访问此页面') ||
                                  pageText.includes('请尝试：') ||
                                  pageText.includes('检查连接') ||
                                  pageText.includes('检查代理和防火墙');
            
            if (hasTimeoutError) {
                console.log('🚨 检测到网站超时错误');
                
                // 获取错误详情
                const errorDetails = {
                    page_url: window.location.href,
                    page_title: document.title,
                    error_text: pageText.substring(0, 500), // 截取前500字符
                    user_agent: navigator.userAgent,
                    timestamp: new Date().toISOString()
                };
                
                // 发送超时通知
                await sendTimeoutNotification(errorDetails);
                
                // 显示超时警告
                showTimeoutWarning();
            }
        } catch (error) {
            console.error('检测网站超时失败:', error);
        }
    }
    
    // 显示超时警告
    function showTimeoutWarning() {
        // 移除已存在的警告
        removeTimeoutWarning();
        
        const warning = document.createElement('div');
        warning.id = 'timeout-warning';
        warning.style.position = 'fixed';
        warning.style.top = '50%';
        warning.style.left = '50%';
        warning.style.transform = 'translate(-50%, -50%)';
        warning.style.backgroundColor = 'rgba(255, 107, 107, 0.95)';
        warning.style.color = 'white';
        warning.style.padding = '25px';
        warning.style.borderRadius = '12px';
        warning.style.zIndex = '1000001';
        warning.style.fontSize = '16px';
        warning.style.fontWeight = 'bold';
        warning.style.textAlign = 'center';
        warning.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.6)';
        warning.style.maxWidth = '450px';
        warning.style.lineHeight = '1.6';
        warning.style.border = '2px solid rgba(255, 255, 255, 0.3)';
        
        warning.innerHTML = `
            <div style="margin-bottom: 20px; font-size: 20px;">⚠️ 网站超时警告</div>
            <div style="margin-bottom: 15px;">检测到 PlayOnTube 网站访问超时</div>
            <div style="margin-bottom: 20px;">已发送邮件通知管理员</div>
            <div style="margin-bottom: 20px;">
                <button id="timeout-warning-close" style="
                    background: rgba(255, 255, 255, 0.2); 
                    color: white; 
                    border: 1px solid rgba(255, 255, 255, 0.3); 
                    padding: 12px 20px; 
                    border-radius: 8px; 
                    cursor: pointer;
                    font-weight: bold;
                    transition: background-color 0.3s;
                " onmouseover="this.style.backgroundColor='rgba(255, 255, 255, 0.3)'" onmouseout="this.style.backgroundColor='rgba(255, 255, 255, 0.2)'">
                    知道了
                </button>
            </div>
        `;
        
        document.body.appendChild(warning);
        
        // 添加关闭按钮事件
        document.getElementById('timeout-warning-close').addEventListener('click', () => {
            warning.remove();
        });
        
        // 5秒后自动关闭
        setTimeout(() => {
            if (document.body.contains(warning)) {
                warning.remove();
            }
        }, 5000);
    }
    
    // 移除超时警告
    function removeTimeoutWarning() {
        const warning = document.getElementById('timeout-warning');
        if (warning) {
            warning.remove();
        }
    }
    
    // 基于系统时间的上传机制
    let sessionStartTime = Date.now();
    let lastUploadTime = Date.now();
    const UPLOAD_INTERVAL = 5 * 60 * 1000; // 5分钟上传一次
    
    // 定期上传数据（基于系统时间）
    setInterval(() => {
        // 严格检查用户登录状态，未登录用户不允许执行上传逻辑
        if (!userInfo.isLoggedIn) {
            return;
        }
        
        // 验证用户信息是否有效
        if (!userInfo.username && !userInfo.email) {
            return;
        }
        
        const currentTime = Date.now();
        const sessionDuration = currentTime - sessionStartTime;
        const timeSinceLastUpload = currentTime - lastUploadTime;
        
        // 如果距离上次上传超过5分钟，则上传数据
        if (timeSinceLastUpload >= UPLOAD_INTERVAL) {
            uploadStatsToDatabase(sessionDuration);
            lastUploadTime = currentTime;
        }
    }, 60000); // 每分钟检查一次
    
    // 页面卸载时上传数据
    window.addEventListener('beforeunload', () => {
        // 严格检查用户登录状态，未登录用户不允许上传数据
        if (userInfo.isLoggedIn && (userInfo.username || userInfo.email)) {
            const sessionDuration = Date.now() - sessionStartTime;
            uploadStatsToDatabase(sessionDuration);
        }
    });
    
    // 页面可见性变化时重新计算会话时间
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            // 页面重新可见时，重新开始计时
            sessionStartTime = Date.now();
        }
    });
    
    // 初始化
    loadUserInfo();
    // 只有在用户已登录的情况下才初始化数据库连接
    if (userInfo.isLoggedIn) {
        initializeDatabase();
    }

    function isVisible(element) {
        if (!element) return false;
        const rect = element.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return false;
        const style = window.getComputedStyle(element);
        if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity || '1') === 0) return false;
        return true;
    }

    function findSkipButton() {
        const adWrapper = document.querySelector('.ad-wrapper.adVideo') || document.querySelector('.ad-wrapper.position-relative.adVideo');
        const selectors = [
            'button.skip-btn',
            '.skip-btn',
            'button.ad-btn',
            '.ad-btn',
            'button[class*="skip" i]',
            '[class*="skip" i]'
        ];
        const scopeNodes = [];
        if (adWrapper) scopeNodes.push(adWrapper);
        scopeNodes.push(document);

        const candidates = [];
        for (const scope of scopeNodes) {
            for (const sel of selectors) {
                scope.querySelectorAll(sel).forEach(n => candidates.push(n));
            }
        }
        // 文本匹配兜底
        document.querySelectorAll('button, .btn, [role="button"]').forEach(btn => {
            const text = (btn.textContent || '').trim().toLowerCase();
            if (text.includes('skip') || text.includes('跳过')) candidates.push(btn);
        });

        const unique = Array.from(new Set(candidates));
        return unique.find(el => isVisible(el));
    }

    function isSkipButtonReady(button) {
        if (!button) return false;
        const ariaDisabled = (button.getAttribute('aria-disabled') || '').toLowerCase();
        const isDisabled = button.disabled || button.hasAttribute('disabled') || ariaDisabled === 'true';
        const pointerBlocked = window.getComputedStyle(button).pointerEvents === 'none';
        return !isDisabled && !pointerBlocked;
    }

    // Robust click helper for tough elements
    function robustClick(element) {
        try {
            if (!element) return false;
            element.scrollIntoView({ behavior: 'auto', block: 'center', inline: 'center' });
            const rect = element.getBoundingClientRect();
            const x = rect.left + Math.min(rect.width - 1, Math.max(1, rect.width / 2));
            const y = rect.top + Math.min(rect.height - 1, Math.max(1, rect.height / 2));
            const events = ['pointerover', 'pointerdown', 'mousedown', 'mouseup', 'pointerup', 'click'];
            for (const type of events) {
                try {
                    // 尝试使用标准的 MouseEvent 构造函数
                    const evt = new MouseEvent(type, { 
                        bubbles: true, 
                        cancelable: true, 
                        clientX: x, 
                        clientY: y 
                    });
                    element.dispatchEvent(evt);
                } catch (mouseEventError) {
                    // 如果 MouseEvent 失败，尝试使用 Event
                    try {
                        const evt = new Event(type, { bubbles: true, cancelable: true });
                        element.dispatchEvent(evt);
                    } catch (eventError) {
                        // 静默处理错误
                    }
                }
            }
            // 直接调用 click 兜底
            if (typeof element.click === 'function') element.click();
            return true;
        } catch (e) {
            try { if (typeof element.click === 'function') element.click(); } catch (_) {}
            return false;
        }
    }
    let navigatingToNext = false;

    // Persistent UI panel element
    let counterPanel = null;
    let counterTextEl = null;
    let isDraggingPanel = false;
    let dragOffsetX = 0;
    let dragOffsetY = 0;
    let previousUrl = '';
    let sameUrlRepeatCount = 0;

    function savePanelPosition(left, top) {
        try {
            localStorage.setItem('panelPosition', JSON.stringify({ left, top }));
        } catch (e) {}
    }

    function loadPanelPosition() {
        try {
            const raw = localStorage.getItem('panelPosition');
            if (!raw) return null;
            const pos = JSON.parse(raw);
            if (typeof pos.left === 'number' && typeof pos.top === 'number') return pos;
        } catch (e) {}
        return null;
    }

    // Increment video play counter and update UI
    function incrementPlayCount() {
        videoPlayCount++;
        localStorage.setItem('videoPlayCount', videoPlayCount);
        
        // 今日统计
        const today = new Date().toDateString();
        const todayCount = parseInt(localStorage.getItem(`todayVideoPlayCount_${today}`)) || 0;
        localStorage.setItem(`todayVideoPlayCount_${today}`, todayCount + 1);
        
        updateCounterPanel();
        
        // 严格检查用户登录状态，未登录用户不允许上传数据
        if (userInfo.isLoggedIn && (userInfo.username || userInfo.email)) {
            uploadStatsToDatabase();
        }
    }

    // Increment ad watched counter and update UI (count at most once per video)
    function incrementAdCount() {
        if (adCountedThisVideo) return;
        adWatchedCount++;
        adCountedThisVideo = true;
        localStorage.setItem('adWatchedCount', adWatchedCount);
        
        // 今日统计
        const today = new Date().toDateString();
        const todayCount = parseInt(localStorage.getItem(`todayAdWatchedCount_${today}`)) || 0;
        localStorage.setItem(`todayAdWatchedCount_${today}`, todayCount + 1);
        
        updateCounterPanel();
        
        // 严格检查用户登录状态，未登录用户不允许上传数据
        if (userInfo.isLoggedIn && (userInfo.username || userInfo.email)) {
            uploadStatsToDatabase();
        }
    }

    // Create and update persistent counter panel (draggable)
    function createCounterPanel() {
        counterPanel = document.createElement('div');
        counterPanel.style.position = 'fixed';
        counterPanel.style.top = '20px';
        counterPanel.style.left = '';
        counterPanel.style.right = '';
        counterPanel.style.minWidth = '240px';
        counterPanel.style.maxWidth = '60vw';
        counterPanel.style.backgroundColor = 'rgba(0, 0, 0, 0.82)';
        counterPanel.style.color = 'white';
        counterPanel.style.padding = '8px 10px';
        counterPanel.style.borderRadius = '8px';
        counterPanel.style.zIndex = '999999';
        counterPanel.style.fontSize = '14px';
        counterPanel.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.35)';
        counterPanel.style.backdropFilter = 'blur(2px)';
        counterPanel.style.userSelect = 'none';

        // Header as drag handle
        const header = document.createElement('div');
        header.textContent = 'PlayOnTube 控制台（可拖拽）';
        header.style.fontWeight = '600';
        header.style.cursor = 'move';
        header.style.marginBottom = '6px';
        header.style.display = 'flex';
        header.style.alignItems = 'center';
        header.style.gap = '8px';

        // Body content
        const body = document.createElement('div');
        body.style.display = 'flex';
        body.style.alignItems = 'center';
        body.style.gap = '10px';
        body.style.flexWrap = 'wrap';

        counterTextEl = document.createElement('div');
        counterTextEl.style.whiteSpace = 'nowrap';
        updateCounterPanel();

        // Speed selector
        const speedLabel = document.createElement('span');
        speedLabel.textContent = '倍速';
        speedLabel.style.opacity = '0.9';
        const speedSelect = document.createElement('select');
        speedSelect.style.padding = '4px 6px';
        speedSelect.style.borderRadius = '6px';
        speedSelect.style.border = '1px solid rgba(255,255,255,0.25)';
        speedSelect.style.background = 'rgba(255,255,255,0.06)';
        speedSelect.style.color = '#fff';
        speedSelect.style.fontSize = '13px';
        speedSelect.style.cursor = 'pointer';
        const rates = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 4];
        rates.forEach(r => {
            const opt = document.createElement('option');
            opt.value = String(r);
            opt.textContent = `${r}×`;
            speedSelect.appendChild(opt);
        });
        speedSelect.value = String(DESIRED_PLAYBACK_RATE);
        speedSelect.addEventListener('change', () => {
            const newRate = parseFloat(speedSelect.value);
            if (!isNaN(newRate)) {
                setGlobalPlaybackRate(newRate);
            }
        });

        const configButton = document.createElement('button');
        configButton.textContent = '设置播放列表';
        configButton.style.backgroundColor = '#4CAF50';
        configButton.style.color = 'white';
        configButton.style.padding = '6px 10px';
        configButton.style.border = 'none';
        configButton.style.borderRadius = '6px';
        configButton.style.cursor = 'pointer';
        configButton.style.fontSize = '13px';
        configButton.addEventListener('click', () => {
            const newFirstUrl = prompt('请输入第一个视频的 URL:', FIRST_VIDEO_URL);
            if (newFirstUrl && newFirstUrl.includes('playontube.com/play/') && (newFirstUrl.includes('list=96788music') || newFirstUrl.includes('list=yixiao'))) {
                FIRST_VIDEO_URL = newFirstUrl;
                localStorage.setItem('firstVideoUrl', FIRST_VIDEO_URL);
            } else if (newFirstUrl) {
                alert('请输入有效的 PlayOnTube 播放列表 URL！');
            }

            const newLastIndex = prompt('请输入最后一个视频的索引 (正整数):', LAST_VIDEO_INDEX);
            if (newLastIndex && !isNaN(newLastIndex) && parseInt(newLastIndex) > 0) {
                LAST_VIDEO_INDEX = parseInt(newLastIndex);
                localStorage.setItem('lastVideoIndex', LAST_VIDEO_INDEX);
            } else if (newLastIndex) {
                alert('请输入有效的正整数索引！');
            }
        });

        body.appendChild(counterTextEl);
        body.appendChild(speedLabel);
        body.appendChild(speedSelect);
        body.appendChild(configButton);

        counterPanel.appendChild(header);
        counterPanel.appendChild(body);
        document.body.appendChild(counterPanel);

        // Restore or set default position
        const saved = loadPanelPosition();
        if (saved) {
            counterPanel.style.left = `${saved.left}px`;
            counterPanel.style.top = `${saved.top}px`;
        } else {
            // Default to top-right with 20px margin
            requestAnimationFrame(() => {
                const panelWidth = counterPanel.offsetWidth;
                const left = Math.max(10, window.innerWidth - panelWidth - 20);
                counterPanel.style.left = `${left}px`;
                counterPanel.style.top = '20px';
                savePanelPosition(left, 20);
            });
        }

        // Drag logic (mouse)
        header.addEventListener('mousedown', (e) => {
            isDraggingPanel = true;
            dragOffsetX = e.clientX - counterPanel.offsetLeft;
            dragOffsetY = e.clientY - counterPanel.offsetTop;
            counterPanel.style.opacity = '0.9';
            document.addEventListener('mousemove', onDragMove);
            document.addEventListener('mouseup', onDragEnd);
        });

        // Drag logic (touch)
        header.addEventListener('touchstart', (e) => {
            const t = e.touches[0];
            isDraggingPanel = true;
            dragOffsetX = t.clientX - counterPanel.offsetLeft;
            dragOffsetY = t.clientY - counterPanel.offsetTop;
            counterPanel.style.opacity = '0.9';
            document.addEventListener('touchmove', onDragMoveTouch, { passive: false });
            document.addEventListener('touchend', onDragEndTouch);
        });

        window.addEventListener('resize', () => {
            const left = Math.min(Math.max(0, counterPanel.offsetLeft), Math.max(0, window.innerWidth - counterPanel.offsetWidth));
            const top = Math.min(Math.max(0, counterPanel.offsetTop), Math.max(0, window.innerHeight - counterPanel.offsetHeight));
            counterPanel.style.left = `${left}px`;
            counterPanel.style.top = `${top}px`;
            savePanelPosition(left, top);
        });
    }

    function setGlobalPlaybackRate(rate) {
        DESIRED_PLAYBACK_RATE = rate;
        try { localStorage.setItem('playbackRate', String(rate)); } catch (e) {}
        const video = document.querySelector('video');
        if (video) applyPlaybackRateTo(video);
    }

    function applyPlaybackRateTo(video) {
        try {
            if (!video) return;
            if (typeof DESIRED_PLAYBACK_RATE === 'number' && !isNaN(DESIRED_PLAYBACK_RATE)) {
                if (Math.abs(video.playbackRate - DESIRED_PLAYBACK_RATE) > 0.01) {
                    video.playbackRate = DESIRED_PLAYBACK_RATE;
                }
            }
        } catch (e) {
            // 静默处理错误
        }
    }

    function onDragMove(e) {
        if (!isDraggingPanel) return;
        const left = Math.min(Math.max(0, e.clientX - dragOffsetX), Math.max(0, window.innerWidth - counterPanel.offsetWidth));
        const top = Math.min(Math.max(0, e.clientY - dragOffsetY), Math.max(0, window.innerHeight - counterPanel.offsetHeight));
        counterPanel.style.left = `${left}px`;
        counterPanel.style.top = `${top}px`;
    }

    function onDragEnd() {
        if (!isDraggingPanel) return;
        isDraggingPanel = false;
        counterPanel.style.opacity = '1';
        savePanelPosition(counterPanel.offsetLeft, counterPanel.offsetTop);
        document.removeEventListener('mousemove', onDragMove);
        document.removeEventListener('mouseup', onDragEnd);
    }

    function onDragMoveTouch(e) {
        if (!isDraggingPanel) return;
        const t = e.touches[0];
        const left = Math.min(Math.max(0, t.clientX - dragOffsetX), Math.max(0, window.innerWidth - counterPanel.offsetWidth));
        const top = Math.min(Math.max(0, t.clientY - dragOffsetY), Math.max(0, window.innerHeight - counterPanel.offsetHeight));
        counterPanel.style.left = `${left}px`;
        counterPanel.style.top = `${top}px`;
        e.preventDefault();
    }

    function onDragEndTouch() {
        if (!isDraggingPanel) return;
        isDraggingPanel = false;
        counterPanel.style.opacity = '1';
        savePanelPosition(counterPanel.offsetLeft, counterPanel.offsetTop);
        document.removeEventListener('touchmove', onDragMoveTouch);
        document.removeEventListener('touchend', onDragEndTouch);
    }

    function updateCounterPanel() {
        if (counterTextEl) {
            const today = new Date().toDateString();
            const todayVideoCount = parseInt(localStorage.getItem(`todayVideoPlayCount_${today}`)) || 0;
            const todayAdCount = parseInt(localStorage.getItem(`todayAdWatchedCount_${today}`)) || 0;
            
            // 计算当前会话时长
            const currentSessionDuration = Date.now() - sessionStartTime;
            const sessionMinutes = Math.floor(currentSessionDuration / 60000);
            const sessionSeconds = Math.floor((currentSessionDuration % 60000) / 1000);
            const sessionTimeStr = `${sessionMinutes}:${sessionSeconds.toString().padStart(2, '0')}`;
            
            // 检查当前页面是否为登录相关页面
            const currentPath = window.location.pathname;
            const currentUrl = window.location.href;
            const isLoginPage = currentPath.includes('/user/login') || currentUrl.includes('/user/login');
            const isRegisterPage = currentPath.includes('/user/register') || currentUrl.includes('/user/register');
            const isUserPage = currentPath.includes('/user/') && !currentPath.includes('/play/');
            
            // 用户信息显示
            const userDisplay = userInfo.isLoggedIn ? 
                `用户: ${userInfo.displayName || userInfo.username || '未知'}` : 
                '用户: 未登录 🔒';
            
            // 在登录相关页面显示特殊信息
            if (isLoginPage || isRegisterPage || isUserPage) {
                counterTextEl.innerHTML = `<span style="color: #4CAF50; font-weight: bold;">${userDisplay} | 当前在登录页面</span>`;
                // 改变面板背景色为绿色
                if (counterPanel) {
                    counterPanel.style.backgroundColor = 'rgba(76, 175, 80, 0.9)';
                    counterPanel.style.border = '2px solid #4CAF50';
                }
            } else if (!userInfo.isLoggedIn) {
                // 未登录状态下显示特殊提示
                counterTextEl.innerHTML = `<span style="color: #ff6b6b; font-weight: bold;">${userDisplay} | 需要登录才能播放视频</span>`;
                // 改变面板背景色以示警告
                if (counterPanel) {
                    counterPanel.style.backgroundColor = 'rgba(255, 0, 0, 0.9)';
                    counterPanel.style.border = '2px solid #ff6b6b';
                }
            } else {
                counterTextEl.textContent = `${userDisplay} | 会话: ${sessionTimeStr} | 总播放: ${videoPlayCount} | 今日: ${todayVideoCount} | 总广告: ${adWatchedCount} | 今日广告: ${todayAdCount}`;
                // 恢复正常背景色
                if (counterPanel) {
                    counterPanel.style.backgroundColor = 'rgba(0, 0, 0, 0.82)';
                    counterPanel.style.border = 'none';
                }
            }
        }
    }

    // Check if on homepage or non-play page
    function checkAndRedirect() {
        const currentPath = window.location.pathname;
        const currentUrl = window.location.href;
        
        // 如果是登录页面，不执行跳转
        if (currentPath.includes('/user/login') || currentUrl.includes('/user/login')) {
            return false;
        }
        
        // 如果是注册页面，也不执行跳转
        if (currentPath.includes('/user/register') || currentUrl.includes('/user/register')) {
            return false;
        }
        
        // 如果是其他用户相关页面（如个人资料、设置等），也不执行跳转
        if (currentPath.includes('/user/') && !currentPath.includes('/play/')) {
            return false;
        }
        
        // 只有在非播放页面且不是用户相关页面时才跳转
        if (currentPath === '/' || !currentPath.startsWith('/play/')) {
            window.location.href = FIRST_VIDEO_URL;
            return true;
        }
        return false;
    }

    // Get current video index
    function getCurrentIndex() {
        const urlParams = new URLSearchParams(window.location.search);
        return parseInt(urlParams.get('index')) || 1;
    }

    // Click play button
    function clickPlayButton() {
        const playButton = document.querySelector('button[data-plyr="play"]');
        if (playButton && playButton.getAttribute('aria-pressed') === 'false') {
            playButton.click();
        }
    }

    // Simulate mouse click on video
    function simulateMouseClick() {
        const video = document.querySelector('video');
        if (video) {
            const rect = video.getBoundingClientRect();
            const x = rect.left + rect.width / 2;
            const y = rect.top + rect.height / 2;
            const clickEvent = new MouseEvent('click', {
                view: window,
                bubbles: true,
                cancelable: true,
                clientX: x,
                clientY: y
            });
            video.dispatchEvent(clickEvent);
        }
    }

    // Skip ad and then go next
    function skipAd() {
        const skipButton = findSkipButton();
        if (!skipButton) return false;
        const ready = isSkipButtonReady(skipButton);
        if (!ready) return false;
        // 多次快速尝试，避免一次点击被拦截
        for (let i = 0; i < 3; i++) {
            setTimeout(() => robustClick(skipButton), i * 150);
        }
        if (!adSkippedThisVideo) {
            adSkippedThisVideo = true;
            // 跳过广告也计为"已看过广告"
            if (!adCountedThisVideo) incrementAdCount();
            // 不在此处计数，等广告容器真正移除后再计
            const mainVideo = document.querySelector('video:not(.ad-player)');
            if (mainVideo && mainVideo.paused) {
                tryPlayVideo(mainVideo);
            }
        }
        return true;
    }

    // Wait until ad skip becomes available, then click and go next
    function waitForSkippableAdThenNext(maxWaitMs = 300000) {
        if (adSkippedThisVideo || navigatingToNext || adWatcherActive) return;
        adWatcherActive = true;
        const startedAt = Date.now();
        const adVideo = document.querySelector('video.ad-player');
        const adWrapper = document.querySelector('.ad-wrapper.adVideo') || document.querySelector('.ad-wrapper.position-relative.adVideo');

        let finished = false;

        const cleanUp = () => {
            finished = true;
            clearInterval(pollId);
            if (observer) observer.disconnect();
            adWatcherActive = false;
        };

        const pollSkipReady = () => {
            if (adSkippedThisVideo || navigatingToNext || finished) return;
            const elapsed = Date.now() - startedAt;
            const skipButton = findSkipButton();
            if (skipButton) {
                const ready = isSkipButtonReady(skipButton);
                if (ready && skipAd()) {
                    // 先不清理，等待容器移除确认
                }
                if (!skipButton.dataset.observing) {
                    try {
                        const mo = new MutationObserver(() => {
                            if (isSkipButtonReady(skipButton)) {
                                skipAd();
                            }
                        });
                        mo.observe(skipButton, { attributes: true, attributeFilter: ['disabled', 'aria-disabled', 'class', 'style'] });
                        skipButton.dataset.observing = '1';
                    } catch (e) {}
                }
            }
            // 若超时，兜底：仅在确实无法检测到按钮可点击时再跳转
            if (elapsed >= maxWaitMs) {
                if (!adCountedThisVideo) incrementAdCount();
                cleanUp();
            }
        };

        const pollId = setInterval(pollSkipReady, 300);

        // 监听广告容器移除（广告自然结束或被站点关闭）作为兜底
        let observer = null;
        if (adWrapper && adWrapper.parentNode) {
            observer = new MutationObserver(() => {
                if (finished) return;
                if (!document.body.contains(adWrapper)) {
                    if (!adCountedThisVideo) incrementAdCount();
                    cleanUp();
                }
            });
            observer.observe(document.body, { childList: true, subtree: true });
        }

        // 广告视频结束后，继续等待按钮可点，而不是立即跳过当前视频
        if (adVideo) {
            adVideo.addEventListener('ended', () => {
            }, { once: true });
        }
    }

    function goNextAfterAd() {
        // 新策略：广告处理不再强制跳到下一条，仅保留接口以备后续扩展
    }

    // Attempt to play video
    function tryPlayVideo(video, retries = MAX_PAUSE_RETRIES) {
        if (!video) return;
        if (video.paused && retries > 0) {
            video.play().catch(err => {
                setTimeout(() => tryPlayVideo(video, retries - 1), PAUSE_RETRY_INTERVAL);
            });
        }
    }

    // Get next video URL
    function getNextVideoUrl() {
        const currentIndex = getCurrentIndex();
        if (currentIndex === LAST_VIDEO_INDEX) {
            incrementPlayCount();
            return FIRST_VIDEO_URL;
        }
        const playlistLinks = document.querySelectorAll('a[href*="list=yixiao"]');
        const nextIndex = currentIndex + 1;
        for (let link of playlistLinks) {
            const linkParams = new URLSearchParams(link.search);
            const linkIndex = parseInt(linkParams.get('index'));
            if (linkIndex === nextIndex) {
                return link.href;
            }
        }
        incrementPlayCount();
        return FIRST_VIDEO_URL;
    }

    // Enforce 5-minute max play time
    function enforceMaxPlayTime(video) {
        if (!video) return;
        const timeout = setTimeout(() => {
            window.location.href = getNextVideoUrl();
        }, MAX_PLAY_TIME);
        video.addEventListener('ended', () => clearTimeout(timeout));
        video.addEventListener('pause', () => clearTimeout(timeout));
    }

    // Monitor video playback
    function monitorVideo(attempts = 10) {
        // 检查登录状态，如果未登录则不执行视频播放逻辑
        if (!userInfo.isLoggedIn) {
            return;
        }
        
        const video = document.querySelector('video');
        const playButton = document.querySelector('button[data-plyr="play"]');
        if (video || playButton) {
            // reset flags for this video
            adSkippedThisVideo = false;
            adCountedThisVideo = false;
            navigatingToNext = false;
            if (video) {
                // Set playback rate once media is ready
                const setRateNow = () => applyPlaybackRateTo(video);
                video.addEventListener('loadedmetadata', setRateNow, { once: true });
                // Enforce if changed by site
                video.addEventListener('ratechange', () => {
                    if (Math.abs(video.playbackRate - DESIRED_PLAYBACK_RATE) > 0.01) {
                        applyPlaybackRateTo(video);
                    }
                });
                // Also try immediately
                applyPlaybackRateTo(video);
                video.addEventListener('ended', () => {
                    incrementPlayCount();
                    // 视频结束后不强制跳转，由站点逻辑决定是否有广告或切换下一条
                });
                video.addEventListener('pause', () => {
                    tryPlayVideo(video);
                });
                enforceMaxPlayTime(video);
                setInterval(() => simulateMouseClick(), CLICK_INTERVAL);
            }
            clickPlayButton();
            waitForSkippableAdThenNext();
        } else if (attempts > 0) {
            setTimeout(() => monitorVideo(attempts - 1), 2000);
        }
    }

    // 若链接连续两次相同，且处于最后一个索引，跳回第一个
    function maybeLoopToFirstIfStuck() {
        const currentUrl = window.location.href;
        if (currentUrl === previousUrl) {
            sameUrlRepeatCount++;
        } else {
            sameUrlRepeatCount = 0;
            previousUrl = currentUrl;
        }
        const currentIndex = getCurrentIndex();
        if (sameUrlRepeatCount >= 2 && currentIndex === LAST_VIDEO_INDEX) {
            window.location.href = FIRST_VIDEO_URL;
        }
    }

    // Observe page for dynamic loading
    function observePage(callback) {
        const observer = new MutationObserver((mutations, obs) => {
            const video = document.querySelector('video') || document.querySelector('button[data-plyr="play"]');
            if (video) {
                obs.disconnect();
                callback();
            }
        });
        observer.observe(document.body, { childList: true, subtree: true });
    }

    // 检查用户登录状态并获取信息
    function checkLoginStatus() {
        const userInfoElement = document.querySelector('.user-info');
        if (!userInfoElement) {
            if (!loginReminderShown) {
                loginReminderShown = true;
                showLoginReminder();
                // 阻止视频播放
                preventVideoPlayback();
            }
            userInfo.isLoggedIn = false;
            return false;
        }
        
        // 获取最新的用户信息
        const previousLoginState = userInfo.isLoggedIn;
        getUserInfo();
        
        // 检查用户信息是否有效
        if (!userInfo.isLoggedIn) {
            // 用户信息无效，显示登录提醒
            if (!loginReminderShown) {
                loginReminderShown = true;
                showLoginReminder();
                // 阻止视频播放
                preventVideoPlayback();
            }
            return false;
        }
        
        // 如果用户刚刚登录（之前未登录，现在已登录），立即上传用户信息
        if (!previousLoginState && userInfo.isLoggedIn) {
            // 初始化数据库连接
            initializeDatabase();
            // 立即上传，会话时长为0
            uploadStatsToDatabase(0);
            // 移除登录提醒并恢复视频播放
            removeLoginReminder();
            enableVideoPlayback();
        }
        
        return true;
    }
    
    // 阻止视频播放
    function preventVideoPlayback() {
        // 暂停所有视频
        const videos = document.querySelectorAll('video');
        videos.forEach(video => {
            if (!video.paused) {
                video.pause();
            }
            // 阻止播放
            const originalPlay = video.play;
            video.play = function() {
                return Promise.reject(new Error('需要登录才能播放视频'));
            };
        });
        
        // 阻止播放按钮点击
        const playButtons = document.querySelectorAll('button[data-plyr="play"]');
        playButtons.forEach(button => {
            button.style.opacity = '0.5';
            button.style.pointerEvents = 'none';
            button.title = '需要登录才能播放';
        });
        
        // 添加遮罩层
        addVideoOverlay();
    }
    
    // 恢复视频播放
    function enableVideoPlayback() {
        // 恢复视频播放功能
        const videos = document.querySelectorAll('video');
        videos.forEach(video => {
            // 恢复原始播放方法
            if (video._originalPlay) {
                video.play = video._originalPlay;
            }
        });
        
        // 恢复播放按钮
        const playButtons = document.querySelectorAll('button[data-plyr="play"]');
        playButtons.forEach(button => {
            button.style.opacity = '1';
            button.style.pointerEvents = 'auto';
            button.title = '';
        });
        
        // 移除遮罩层
        removeVideoOverlay();
    }
    
    // 添加视频遮罩层
    function addVideoOverlay() {
        // 移除已存在的遮罩层
        removeVideoOverlay();
        
        const overlay = document.createElement('div');
        overlay.id = 'login-video-overlay';
        overlay.style.position = 'fixed';
        overlay.style.top = '0';
        overlay.style.left = '0';
        overlay.style.width = '100%';
        overlay.style.height = '100%';
        overlay.style.backgroundColor = 'rgba(0, 0, 0, 0.7)';
        overlay.style.zIndex = '999999';
        overlay.style.display = 'flex';
        overlay.style.alignItems = 'center';
        overlay.style.justifyContent = 'center';
        overlay.style.cursor = 'pointer';
        
        overlay.innerHTML = `
            <div style="
                background: rgba(255, 0, 0, 0.9);
                color: white;
                padding: 30px;
                border-radius: 15px;
                text-align: center;
                max-width: 400px;
                box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);
            ">
                <div style="font-size: 24px; margin-bottom: 15px;">🔒</div>
                <div style="font-size: 18px; font-weight: bold; margin-bottom: 10px;">需要登录</div>
                <div style="margin-bottom: 20px;">请先登录 PlayOnTube 后才能观看视频</div>
                <a href="https://www.playontube.com/user/login" target="_blank" style="
                    background: #4CAF50;
                    color: white;
                    text-decoration: none;
                    padding: 12px 24px;
                    border-radius: 8px;
                    font-weight: bold;
                    display: inline-block;
                    transition: background-color 0.3s;
                " onmouseover="this.style.backgroundColor='#45a049'" onmouseout="this.style.backgroundColor='#4CAF50'">
                    🔗 立即登录
                </a>
            </div>
        `;
        
        // 点击遮罩层也跳转到登录页面
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                window.open('https://www.playontube.com/user/login', '_blank');
            }
        });
        
        document.body.appendChild(overlay);
    }
    
    // 移除视频遮罩层
    function removeVideoOverlay() {
        const overlay = document.getElementById('login-video-overlay');
        if (overlay) {
            overlay.remove();
        }
    }
    
    // 移除登录提醒
    function removeLoginReminder() {
        const reminder = document.getElementById('login-reminder');
        if (reminder) {
            reminder.remove();
        }
        loginReminderShown = false;
    }

    // 显示登录提醒
    function showLoginReminder() {
        const reminder = document.createElement('div');
        reminder.id = 'login-reminder';
        reminder.style.position = 'fixed';
        reminder.style.top = '50%';
        reminder.style.left = '50%';
        reminder.style.transform = 'translate(-50%, -50%)';
        reminder.style.backgroundColor = 'rgba(255, 0, 0, 0.95)';
        reminder.style.color = 'white';
        reminder.style.padding = '25px';
        reminder.style.borderRadius = '12px';
        reminder.style.zIndex = '1000000';
        reminder.style.fontSize = '16px';
        reminder.style.fontWeight = 'bold';
        reminder.style.textAlign = 'center';
        reminder.style.boxShadow = '0 8px 32px rgba(0, 0, 0, 0.6)';
        reminder.style.maxWidth = '450px';
        reminder.style.lineHeight = '1.6';
        reminder.style.border = '2px solid rgba(255, 255, 255, 0.3)';
        
        reminder.innerHTML = `
            <div style="margin-bottom: 20px; font-size: 20px;">🔒 登录要求</div>
            <div style="margin-bottom: 15px;">检测到您尚未登录 PlayOnTube</div>
            <div style="margin-bottom: 20px;">请先登录后才能观看视频</div>
            <div style="margin-bottom: 20px;">
                <a href="https://www.playontube.com/user/login" target="_blank" id="login-link" style="
                    background: #4CAF50; 
                    color: white; 
                    text-decoration: none; 
                    padding: 12px 24px; 
                    border-radius: 8px; 
                    font-weight: bold;
                    display: inline-block;
                    margin-right: 10px;
                    transition: background-color 0.3s;
                " onmouseover="this.style.backgroundColor='#45a049'" onmouseout="this.style.backgroundColor='#4CAF50'">
                    🔗 立即登录
                </a>
                <button id="login-reminder-close" style="
                    background: rgba(255, 255, 255, 0.2); 
                    color: white; 
                    border: 1px solid rgba(255, 255, 255, 0.3); 
                    padding: 12px 20px; 
                    border-radius: 8px; 
                    cursor: pointer;
                    font-weight: bold;
                    transition: background-color 0.3s;
                " onmouseover="this.style.backgroundColor='rgba(255, 255, 255, 0.3)'" onmouseout="this.style.backgroundColor='rgba(255, 255, 255, 0.2)'">
                    稍后再说
                </button>
            </div>
        `;
        
        document.body.appendChild(reminder);
        
        // 添加关闭按钮事件
        document.getElementById('login-reminder-close').addEventListener('click', () => {
            reminder.remove();
        });
        
        // 登录链接点击事件
        document.getElementById('login-link').addEventListener('click', (e) => {
            e.preventDefault();
            window.open('https://www.playontube.com/user/login', '_blank');
            reminder.remove();
        });
    }

    // Initialize on page load
    window.addEventListener('load', () => {
        // 检查当前页面是否为登录相关页面
        const currentPath = window.location.pathname;
        const currentUrl = window.location.href;
        const isLoginPage = currentPath.includes('/user/login') || currentUrl.includes('/user/login');
        const isRegisterPage = currentPath.includes('/user/register') || currentUrl.includes('/user/register');
        const isUserPage = currentPath.includes('/user/') && !currentPath.includes('/play/');
        
        // 在登录相关页面不显示登录提醒和遮罩层
        if (!isLoginPage && !isRegisterPage && !isUserPage) {
            // 检查登录状态并获取用户信息
            checkLoginStatus();
        }
        
        createCounterPanel();
        
        // 启动超时检测
        detectWebsiteTimeout();
        
        if (!checkAndRedirect()) {
            // 检查登录状态
            if (userInfo.isLoggedIn) {
                observePage(() => monitorVideo());
                setInterval(() => {
                    clickPlayButton();
                    waitForSkippableAdThenNext();
                    maybeLoopToFirstIfStuck();
                    // 定期检查登录状态
                    checkLoginStatus();
                }, 3000);
            } else {
                // 未登录状态下，只检查登录状态，不执行视频播放逻辑
                setInterval(() => {
                    // 在登录页面不检查登录状态
                    if (!isLoginPage && !isRegisterPage && !isUserPage) {
                        checkLoginStatus();
                    }
                }, 5000);
            }
            
            // 每秒更新悬浮窗显示（包括会话时长）
            setInterval(() => {
                updateCounterPanel();
            }, 1000);
            
            // 每30秒检测一次网站超时
            setInterval(() => {
                detectWebsiteTimeout();
            }, 30000);
        }
    });

    // Handle visibility changes
    document.addEventListener('visibilitychange', () => {
        // 只有在用户已登录的情况下才执行自动播放逻辑
        if (!userInfo.isLoggedIn) {
            return;
        }
        
        if (document.visibilityState === 'visible') {
            clickPlayButton();
            const video = document.querySelector('video');
            if (video && video.paused) {
                tryPlayVideo(video);
            }
        } else {
            clickPlayButton();
        }
    });
    

})();
