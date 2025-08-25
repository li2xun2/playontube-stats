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
// ==/UserScript==

(function() {
    'use strict';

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
    
    // 数据库上传配置
    const API_BASE = 'http://117.72.214.35:3000/api';
    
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
            
            // 使用GM_xmlhttpRequest发送数据
            GM_xmlhttpRequest({
                method: 'POST',
                url: `${API_BASE}/stats`,
                headers: {
                    'Content-Type': 'application/json'
                },
                data: JSON.stringify(stats),
                onload: function(response) {
                    if (response.status === 200) {
                        const result = JSON.parse(response.responseText);
                        console.log('统计数据上传成功，ID:', result.id, '用户:', userInfo.username || '未登录');
                    } else {
                        console.error('统计数据上传失败:', response.status, response.responseText);
                    }
                },
                onerror: function(error) {
                    console.error('统计数据上传网络错误:', error);
                }
            });
        } catch (error) {
            console.error('统计数据上传失败:', error);
        }
    }
    
    // 定期上传数据（每10分钟）
    setInterval(uploadStatsToDatabase, 10 * 60 * 1000);
    
    // 页面卸载时上传数据
    window.addEventListener('beforeunload', uploadStatsToDatabase);
    
    // 初始化
    loadUserInfo();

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
                const evt = new MouseEvent(type, { view: window, bubbles: true, cancelable: true, clientX: x, clientY: y });
                element.dispatchEvent(evt);
            }
            // 直接调用 click 兜底
            if (typeof element.click === 'function') element.click();
            return true;
        } catch (e) {
            console.log('robustClick 失败: ', e);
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
        
        console.log(`已播放视频数: ${videoPlayCount} (今日: ${todayCount + 1})`);
        updateCounterPanel();
        
        // 异步上传数据
        uploadStatsToDatabase();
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
        
        console.log(`已观看广告数: ${adWatchedCount} (今日: ${todayCount + 1})`);
        updateCounterPanel();
        
        // 异步上传数据
        uploadStatsToDatabase();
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
                console.log('已更新第一个视频 URL:', FIRST_VIDEO_URL);
            } else if (newFirstUrl) {
                alert('请输入有效的 PlayOnTube 播放列表 URL！');
            }

            const newLastIndex = prompt('请输入最后一个视频的索引 (正整数):', LAST_VIDEO_INDEX);
            if (newLastIndex && !isNaN(newLastIndex) && parseInt(newLastIndex) > 0) {
                LAST_VIDEO_INDEX = parseInt(newLastIndex);
                localStorage.setItem('lastVideoIndex', LAST_VIDEO_INDEX);
                console.log('已更新最后一个视频索引:', LAST_VIDEO_INDEX);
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
                    console.log(`已设置倍速为 ${DESIRED_PLAYBACK_RATE}x`);
                }
            }
        } catch (e) {
            console.log('设置倍速失败: ', e);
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
            
            // 用户信息显示
            const userDisplay = userInfo.isLoggedIn ? 
                `用户: ${userInfo.displayName || userInfo.username || '未知'}` : 
                '用户: 未登录';
            
            counterTextEl.textContent = `${userDisplay} | 总播放: ${videoPlayCount} | 今日: ${todayVideoCount} | 总广告: ${adWatchedCount} | 今日广告: ${todayAdCount}`;
        }
    }

    // createConfigUI 已合并到可拖拽面板内
    function createConfigUI() {}

    // Check if on homepage or non-play page
    function checkAndRedirect() {
        const currentPath = window.location.pathname;
        if (currentPath === '/' || !currentPath.startsWith('/play/')) {
            console.log('检测到非播放页面，跳转到第一个视频...');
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
            console.log('检测到播放按钮，自动点击。');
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
            console.log(`模拟鼠标点击视频播放器，位置: (${x}, ${y})`);
        }
    }

    // Skip ad and then go next
    function skipAd() {
        const skipButton = findSkipButton();
        if (!skipButton) return false;
        const ready = isSkipButtonReady(skipButton);
        console.log(`skip 按钮状态: ready=${ready}, disabled=${!!skipButton.disabled}, hasDisabledAttr=${skipButton.hasAttribute('disabled')}, aria='${(skipButton.getAttribute('aria-disabled')||'')}', text='${(skipButton.innerText||skipButton.textContent||'').trim()}'`);
        if (!ready) return false;
        console.log('倒计时结束，自动点击跳过广告');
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
                console.log(`检测到跳过按钮，ready=${ready}, 文本='${(skipButton.innerText||skipButton.textContent||'').trim()}'`);
                if (ready && skipAd()) {
                    // 先不清理，等待容器移除确认
                }
                if (!skipButton.dataset.observing) {
                    try {
                        const mo = new MutationObserver(() => {
                            if (isSkipButtonReady(skipButton)) {
                                console.log('检测到按钮属性变化为可点，立即尝试点击。');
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
                console.log('等待广告可跳过超时，计一次广告并保持当前视频。');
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
                    console.log('检测到广告容器已移除，认为广告结束，仅计数不跳转。');
                    if (!adCountedThisVideo) incrementAdCount();
                    cleanUp();
                }
            });
            observer.observe(document.body, { childList: true, subtree: true });
        }

        // 广告视频结束后，继续等待按钮可点，而不是立即跳过当前视频
        if (adVideo) {
            adVideo.addEventListener('ended', () => {
                console.log('广告视频已结束，继续等待跳过按钮可点击。');
            }, { once: true });
        }
    }

    function goNextAfterAd() {
        // 新策略：广告处理不再强制跳到下一条，仅保留接口以备后续扩展
        console.log('广告流程结束，保持当前视频继续播放。');
    }

    // Attempt to play video
    function tryPlayVideo(video, retries = MAX_PAUSE_RETRIES) {
        if (!video) return;
        if (video.paused && retries > 0) {
            video.play().catch(err => {
                console.log(`播放失败，剩余重试: ${retries}，错误: ${err}`);
                clickPlayButton();
                setTimeout(() => tryPlayVideo(video, retries - 1), PAUSE_RETRY_INTERVAL);
            });
        } else if (retries === 0) {
            console.log('多次尝试播放失败，停止重试。');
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
            console.log('视频播放超5分钟，跳转到下一个视频。');
            window.location.href = getNextVideoUrl();
        }, MAX_PLAY_TIME);
        video.addEventListener('ended', () => clearTimeout(timeout));
        video.addEventListener('pause', () => clearTimeout(timeout));
    }

    // Monitor video playback
    function monitorVideo(attempts = 10) {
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
                    console.log('视频播放结束。');
                    incrementPlayCount();
                    // 视频结束后不强制跳转，由站点逻辑决定是否有广告或切换下一条
                });
                video.addEventListener('pause', () => {
                    console.log('视频暂停，尝试恢复。');
                    tryPlayVideo(video);
                });
                enforceMaxPlayTime(video);
                setInterval(() => simulateMouseClick(), CLICK_INTERVAL);
            }
            clickPlayButton();
            waitForSkippableAdThenNext();
        } else if (attempts > 0) {
            console.log(`未找到视频或播放按钮，剩余重试: ${attempts}`);
            setTimeout(() => monitorVideo(attempts - 1), 2000);
        } else {
            console.log('多次尝试后未找到视频或播放按钮，停止。');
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
            console.log('检测到链接连续两次相同且处于最后一集，跳转至第一个视频。');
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
            }
            userInfo.isLoggedIn = false;
            return false;
        }
        
        // 获取最新的用户信息
        getUserInfo();
        return true;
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

    // Initialize on page load
    window.addEventListener('load', () => {
        console.log('PlayOnTube 播放列表循环脚本启动（支持用户信息获取、数据上传）。');
        
        // 检查登录状态并获取用户信息
        checkLoginStatus();
        
        createCounterPanel();
        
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

    // Handle visibility changes
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            console.log('页面可见，检查播放状态。');
            clickPlayButton();
            const video = document.querySelector('video');
            if (video && video.paused) {
                tryPlayVideo(video);
            }
        } else {
            console.log('页面不可见，保持播放。');
            clickPlayButton();
        }
    });
})();
