// 模块验证脚本
// 用于检查所有模块是否正确加载到全局作用域

console.log('🔍 开始验证模块加载状态...');

// 定义需要验证的模块
const modulesToVerify = {
    // 配置模块
    CONFIG: { type: 'object', description: '全局配置对象' },
    
    // 工具函数
    formatNumber: { type: 'function', description: '数字格式化函数' },
    formatDate: { type: 'function', description: '日期格式化函数' },
    formatTime: { type: 'function', description: '时间格式化函数' },
    debounce: { type: 'function', description: '防抖函数' },
    getDefaultDateRange: { type: 'function', description: '获取默认日期范围函数' },
    getQuickDateRange: { type: 'function', description: '获取快速日期范围函数' },
    
    // API函数
    fetchTodayStats: { type: 'function', description: '获取今日统计API' },
    fetchOverallStats: { type: 'function', description: '获取总体统计API' },
    fetchUserStats: { type: 'function', description: '获取用户统计API' },
    fetchDetailedData: { type: 'function', description: '获取详细数据API' },
    loginUser: { type: 'function', description: '用户登录API' },
    fetchUserDetails: { type: 'function', description: '获取用户详情API' },
    
    // 图表函数
    createTrendChart: { type: 'function', description: '创建趋势图表函数' },
    updateChart: { type: 'function', description: '更新图表函数' },
    destroyChart: { type: 'function', description: '销毁图表函数' },
    
    // 分页函数
    renderCurrentPage: { type: 'function', description: '渲染当前页函数' },
    setPaginationData: { type: 'function', description: '设置分页数据函数' },
    bindPaginationEvents: { type: 'function', description: '绑定分页事件函数' },
    
    // 认证函数
    checkLoginStatus: { type: 'function', description: '检查登录状态函数' },
    showLoginModal: { type: 'function', description: '显示登录模态框函数' },
    hideLoginModal: { type: 'function', description: '隐藏登录模态框函数' },
    login: { type: 'function', description: '登录函数' },
    logout: { type: 'function', description: '登出函数' },
    
    // 设置函数
    showEmailSettings: { type: 'function', description: '显示邮件设置函数' },
    hideEmailSettings: { type: 'function', description: '隐藏邮件设置函数' },
    saveEmailSettings: { type: 'function', description: '保存邮件设置函数' },
    changePassword: { type: 'function', description: '修改密码函数' },
    
    // UI函数
    updateCurrentPeriodDisplay: { type: 'function', description: '更新当前期间显示函数' },
    setQuickDateRange: { type: 'function', description: '设置快速日期范围函数' },
    showUserDetails: { type: 'function', description: '显示用户详情函数' },
    searchUserDetails: { type: 'function', description: '搜索用户详情函数' },
    
    // 刷新函数
    refreshData: { type: 'function', description: '刷新数据函数' },
    startAutoRefresh: { type: 'function', description: '启动自动刷新函数' },
    stopAutoRefresh: { type: 'function', description: '停止自动刷新函数' },
    initRefresh: { type: 'function', description: '初始化刷新函数' },
    
    // 主应用函数
    bindAllEvents: { type: 'function', description: '绑定所有事件函数' },
    initApp: { type: 'function', description: '初始化应用函数' }
};

// 验证函数
function verifyModule(moduleName, expectedType, description) {
    const module = window[moduleName];
    
    if (module === undefined) {
        console.error(`❌ ${moduleName} - 未找到`);
        return false;
    }
    
    if (expectedType === 'function' && typeof module !== 'function') {
        console.error(`❌ ${moduleName} - 类型错误，期望函数，实际: ${typeof module}`);
        return false;
    }
    
    if (expectedType === 'object' && typeof module !== 'object') {
        console.error(`❌ ${moduleName} - 类型错误，期望对象，实际: ${typeof module}`);
        return false;
    }
    
    console.log(`✅ ${moduleName} - ${description}`);
    return true;
}

// 执行验证
let passedCount = 0;
let totalCount = Object.keys(modulesToVerify).length;

console.log(`\n📋 开始验证 ${totalCount} 个模块...\n`);

Object.entries(modulesToVerify).forEach(([moduleName, config]) => {
    if (verifyModule(moduleName, config.type, config.description)) {
        passedCount++;
    }
});

console.log(`\n📊 验证结果:`);
console.log(`✅ 通过: ${passedCount}/${totalCount}`);
console.log(`❌ 失败: ${totalCount - passedCount}/${totalCount}`);

if (passedCount === totalCount) {
    console.log(`\n🎉 所有模块验证通过！模块化重构成功！`);
} else {
    console.log(`\n⚠️  部分模块验证失败，请检查模块加载顺序和依赖关系。`);
}

// 导出验证函数（如果需要在其他地方使用）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { verifyModule, modulesToVerify };
}
