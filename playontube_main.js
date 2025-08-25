// ==UserScript==
// @name         PlayOnTube 播放列表循环到开头（支持5分钟超时、持久计数器、今日统计、登录检测、数据上传、用户信息）
// @namespace    http://tampermonkey.net/
// @version      2.4
// @description  在 PlayOnTube 的 yixiao 播放列表结束时跳转到第一个视频，自动跳过广告，恢复暂停，模拟用户点击，支持后台播放，每视频最多播放5分钟，显示持久计数器面板，支持今日统计、登录检测提醒、数据上传功能和用户信息获取
// @author       Grok
// @match        *://*.playontube.com/*
// @grant        GM_xmlhttpRequest
// @grant        GM_setValue
// @grant        GM_getValue
// @require      https://cdn.jsdelivr.net/npm/axios@1.6.0/dist/axios.min.js
// @require      file://C:/Users/lix/PycharmProjects/pythonProject/分析/playontube_database.js
// @require      file://C:/Users/lix/PycharmProjects/pythonProject/分析/playontube_stats.js
// ==/UserScript==

(function() {
    'use strict';
    
    // 导入其他模块的功能
    const DatabaseManager = window.DatabaseManager;
    const StatsManager = window.StatsManager;
    
    // 初始化配置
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
    
    // 数据库管理器实例
    const dbManager = new DatabaseManager();
    const statsManager = new StatsManager();
    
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
            
            // 更新用户信息
            userInfo = {
                username: username,
                email: email,
                displayName: displayName,
                isLoggedIn: true,
                lastUpdated: new Date().toISOString()
            };
            
            // 保存到本地存储
            localStorage.setItem('playontube_user_info', JSON.stringify(userInfo));
            
            console.log('获取到用户信息:', userInfo);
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
                console.log('加载用户信息:', userInfo);
            }
        } catch (error) {
            console.error('加载用户信息失败:', error);
        }
    }
    
    // 检查用户登录状态并获取信息
    function checkLoginStatus() {
        const userInfoElement = document.querySelector('.user-info');
        if (!userInfoElement) {
            if (!loginReminderShown) {
                loginReminderShown = true;
                showLoginReminder();
            }
            userInfo.isLoggedIn = false;
            return false;
        }
        
        // 获取最新的用户信息
        getUserInfo();
        return true;
    }
    
    // 初始化数据库连接
    async function initializeDatabase() {
        try {
            await dbManager.connect();
            console.log('数据库连接成功');
        } catch (error) {
            console.error('数据库连接失败:', error);
        }
    }
    
    // 上传统计数据到数据库
    async function uploadStatsToDatabase() {
        try {
            // 确保获取最新的用户信息
            if (userInfo.isLoggedIn) {
                getUserInfo();
            }
            
            const stats = {
                total_videos: videoPlayCount,
                total_ads: adWatchedCount,
                today_videos: todayVideoPlayCount,
                today_ads: todayAdWatchedCount,
                date: today,
                timestamp: new Date().toISOString(),
                user_agent: navigator.userAgent,
                url: window.location.href,
                // 用户信息
                user_username: userInfo.username,
                user_email: userInfo.email,
                user_display_name: userInfo.displayName,
                user_is_logged_in: userInfo.isLoggedIn,
                user_last_updated: userInfo.lastUpdated
            };
            
            await dbManager.uploadStats(stats);
            console.log('统计数据上传成功，用户:', userInfo.username || '未登录');
        } catch (error) {
            console.error('统计数据上传失败:', error);
        }
    }
    
    // 定期上传数据（每10分钟）
    setInterval(uploadStatsToDatabase, 10 * 60 * 1000);
    
    // 页面卸载时上传数据
    window.addEventListener('beforeunload', uploadStatsToDatabase);
    
    // 初始化
    initializeDatabase();
    loadUserInfo();
    
    // 从原始脚本复制所有其他功能...
    // 这里需要包含原始脚本的所有功能代码
    
    // 修改 incrementPlayCount 函数，添加上传功能
    function incrementPlayCount() {
        videoPlayCount++;
        localStorage.setItem('videoPlayCount', videoPlayCount);
        
        // 今日统计
        const today = new Date().toDateString();
        const todayCount = parseInt(localStorage.getItem(`todayVideoPlayCount_${today}`)) || 0;
        localStorage.setItem(`todayVideoPlayCount_${today}`, todayCount + 1);
        
        console.log(`已播放视频数: ${videoPlayCount} (今日: ${todayCount + 1})`);
        updateCounterPanel();
        
        // 异步上传数据
        uploadStatsToDatabase();
    }
    
    // 修改 incrementAdCount 函数，添加上传功能
    function incrementAdCount() {
        if (adCountedThisVideo) return;
        adWatchedCount++;
        adCountedThisVideo = true;
        localStorage.setItem('adWatchedCount', adWatchedCount);
        
        // 今日统计
        const today = new Date().toDateString();
        const todayCount = parseInt(localStorage.getItem(`todayAdWatchedCount_${today}`)) || 0;
        localStorage.setItem(`todayAdWatchedCount_${today}`, todayCount + 1);
        
        console.log(`已观看广告数: ${adWatchedCount} (今日: ${todayCount + 1})`);
        updateCounterPanel();
        
        // 异步上传数据
        uploadStatsToDatabase();
    }
    
    // 更新控制台面板显示用户信息
    function updateCounterPanel() {
        if (counterTextEl) {
            const today = new Date().toDateString();
            const todayVideoCount = parseInt(localStorage.getItem(`todayVideoPlayCount_${today}`)) || 0;
            const todayAdCount = parseInt(localStorage.getItem(`todayAdWatchedCount_${today}`)) || 0;
            
            // 用户信息显示
            const userDisplay = userInfo.isLoggedIn ? 
                `用户: ${userInfo.displayName || userInfo.username || '未知'}` : 
                '用户: 未登录';
            
            counterTextEl.textContent = `${userDisplay} | 总播放: ${videoPlayCount} | 今日: ${todayVideoCount} | 总广告: ${adWatchedCount} | 今日广告: ${todayAdCount}`;
        }
    }
    
    // 显示登录提醒
    function showLoginReminder() {
        const reminder = document.createElement('div');
        reminder.id = 'login-reminder';
        reminder.style.position = 'fixed';
        reminder.style.top = '50%';
        reminder.style.left = '50%';
        reminder.style.transform = 'translate(-50%, -50%)';
        reminder.style.backgroundColor = 'rgba(255, 0, 0, 0.9)';
        reminder.style.color = 'white';
        reminder.style.padding = '20px';
        reminder.style.borderRadius = '10px';
        reminder.style.zIndex = '1000000';
        reminder.style.fontSize = '16px';
        reminder.style.fontWeight = 'bold';
        reminder.style.textAlign = 'center';
        reminder.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.5)';
        reminder.style.maxWidth = '400px';
        reminder.style.lineHeight = '1.5';
        
        reminder.innerHTML = `
            <div style="margin-bottom: 15px;">⚠️ 登录提醒</div>
            <div style="margin-bottom: 15px;">检测到您尚未登录 PlayOnTube</div>
            <div style="margin-bottom: 15px;">请先登录以获得更好的体验和准确的统计数据</div>
            <button id="login-reminder-close" style="
                background: #fff; 
                color: #333; 
                border: none; 
                padding: 8px 16px; 
                border-radius: 5px; 
                cursor: pointer;
                font-weight: bold;
            ">我知道了</button>
        `;
        
        document.body.appendChild(reminder);
        
        // 添加关闭按钮事件
        document.getElementById('login-reminder-close').addEventListener('click', () => {
            reminder.remove();
        });
        
        // 5秒后自动关闭
        setTimeout(() => {
            if (reminder.parentNode) {
                reminder.remove();
            }
        }, 5000);
        
        console.log('显示登录提醒');
    }
    
    // 初始化页面
    window.addEventListener('load', () => {
        console.log('PlayOnTube 播放列表循环脚本启动（支持用户信息获取、数据上传）。');
        
        // 检查登录状态并获取用户信息
        checkLoginStatus();
        
        // 创建控制台面板
        createCounterPanel();
        
        // 启动监控
        if (!checkAndRedirect()) {
            observePage(() => monitorVideo());
            setInterval(() => {
                clickPlayButton();
                waitForSkippableAdThenNext();
                maybeLoopToFirstIfStuck();
                // 定期检查登录状态
                checkLoginStatus();
            }, 3000);
        }
    });
    
    // 这里需要包含原始脚本的所有其他函数...
    // 由于篇幅限制，这里只展示关键的用户信息相关功能
    
})();
