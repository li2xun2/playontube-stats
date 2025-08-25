// 工具函数集合

// 格式化数字
function formatNumber(num) {
    return new Intl.NumberFormat('zh-CN').format(num);
}

// 格式化日期
function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('zh-CN');
}

// 格式化时间
function formatTime(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleString('zh-CN');
}

// 防抖函数
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// 显示加载动画
function showLoading() {
    const loading = document.getElementById('loading');
    if (loading) {
        loading.classList.remove('hidden');
    }
}

// 隐藏加载动画
function hideLoading() {
    const loading = document.getElementById('loading');
    if (loading) {
        loading.classList.add('hidden');
    }
}

// 显示错误消息
function showError(message, containerId = 'error-message') {
    const errorDiv = document.getElementById(containerId);
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.classList.remove('hidden');
    } else {
        alert(message);
    }
}

// 显示成功消息
function showSuccess(message, containerId = 'success-message') {
    const successDiv = document.getElementById(containerId);
    if (successDiv) {
        successDiv.textContent = message;
        successDiv.classList.remove('hidden');
    } else {
        alert(message);
    }
}

// 隐藏消息
function hideMessage(containerId) {
    const div = document.getElementById(containerId);
    if (div) {
        div.classList.add('hidden');
    }
}

// 验证日期范围
function validateDateRange(startDate, endDate) {
    if (!startDate || !endDate) {
        return { valid: false, message: '请选择开始和结束日期' };
    }
    
    if (startDate > endDate) {
        return { valid: false, message: '开始日期不能晚于结束日期' };
    }
    
    return { valid: true };
}

// 获取默认日期范围（最近7天）
function getDefaultDateRange() {
    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 7);
    
    return {
        startDate: sevenDaysAgo.toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0]
    };
}

// 快速日期范围选择
function getQuickDateRange(range) {
    const today = new Date();
    let startDate, endDate;
    
    switch(range) {
        case 'today':
            startDate = today.toISOString().split('T')[0];
            endDate = today.toISOString().split('T')[0];
            break;
        case 'yesterday':
            const yesterday = new Date(today);
            yesterday.setDate(today.getDate() - 1);
            startDate = yesterday.toISOString().split('T')[0];
            endDate = yesterday.toISOString().split('T')[0];
            break;
        case 'last3days':
            const threeDaysAgo = new Date(today);
            threeDaysAgo.setDate(today.getDate() - 3);
            startDate = threeDaysAgo.toISOString().split('T')[0];
            endDate = today.toISOString().split('T')[0];
            break;
        case 'last7days':
            const sevenDaysAgo = new Date(today);
            sevenDaysAgo.setDate(today.getDate() - 7);
            startDate = sevenDaysAgo.toISOString().split('T')[0];
            endDate = today.toISOString().split('T')[0];
            break;
        case 'last30days':
            const thirtyDaysAgo = new Date(today);
            thirtyDaysAgo.setDate(today.getDate() - 30);
            startDate = thirtyDaysAgo.toISOString().split('T')[0];
            endDate = today.toISOString().split('T')[0];
            break;
        case 'thisMonth':
            startDate = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
            endDate = today.toISOString().split('T')[0];
            break;
        case 'lastMonth':
            const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            startDate = lastMonth.toISOString().split('T')[0];
            endDate = new Date(today.getFullYear(), today.getMonth(), 0).toISOString().split('T')[0];
            break;
        default:
            return null;
    }
    
    return { startDate, endDate };
}

// 导出工具函数
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        formatNumber,
        formatDate,
        formatTime,
        debounce,
        showLoading,
        hideLoading,
        showError,
        showSuccess,
        hideMessage,
        validateDateRange,
        getDefaultDateRange,
        getQuickDateRange
    };
}

// 暴露到全局作用域（用于浏览器环境）
if (typeof window !== 'undefined') {
    window.formatNumber = formatNumber;
    window.formatDate = formatDate;
    window.formatTime = formatTime;
    window.debounce = debounce;
    window.showLoading = showLoading;
    window.hideLoading = hideLoading;
    window.showError = showError;
    window.showSuccess = showSuccess;
    window.hideMessage = hideMessage;
    window.validateDateRange = validateDateRange;
    window.getDefaultDateRange = getDefaultDateRange;
    window.getQuickDateRange = getQuickDateRange;
}
