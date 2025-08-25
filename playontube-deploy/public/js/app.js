// 主应用文件 - 整合所有模块

// 页面加载时初始化应用
document.addEventListener('DOMContentLoaded', function() {
    // 绑定所有事件
    bindAllEvents();
    
    // 初始化应用
    initApp();
});

// 绑定所有事件
function bindAllEvents() {
    // 绑定分页事件
    bindPaginationEvents();
    
    // 绑定认证事件
    bindAuthEvents();
    
    // 绑定设置事件
    bindSettingsEvents();
    
    // 绑定UI事件
    bindUIEvents();
    
    // 绑定刷新事件
    bindRefreshEvents();
}

// 初始化应用
function initApp() {
    // 初始化刷新功能（包含数据加载和自动刷新）
    initRefresh();
}

// 全局函数 - 为了兼容HTML中的onclick调用
window.showLoginModal = showLoginModal;
window.hideLoginModal = hideLoginModal;
window.logout = logout;
window.showEmailSettings = showEmailSettings;
window.hideEmailSettings = hideEmailSettings;
window.testEmailNotification = testEmailNotification;
window.changePassword = changePassword;
window.setQuickDateRange = setQuickDateRange;
window.showUserDetails = showUserDetails;
window.searchUserDetails = searchUserDetails;
window.executeUserSearch = executeUserSearch;
window.refreshData = refreshData;

// 导出主应用函数
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        bindAllEvents,
        initApp
    };
}
