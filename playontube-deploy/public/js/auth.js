// 用户认证管理模块

// 用户认证相关变量
let currentUser = null;

// 检查登录状态
async function checkLoginStatus() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        try {
            currentUser = JSON.parse(savedUser);
            updateUserInterface();
        } catch (error) {
            console.error('解析用户信息失败:', error);
            localStorage.removeItem('currentUser');
        }
    }
}

// 更新用户界面
function updateUserInterface() {
    if (currentUser) {
        document.getElementById('login-btn').classList.add('hidden');
        document.getElementById('user-info').classList.remove('hidden');
        document.getElementById('user-display-name').textContent = currentUser.display_name || currentUser.username || currentUser.email;
    } else {
        document.getElementById('login-btn').classList.remove('hidden');
        document.getElementById('user-info').classList.add('hidden');
    }
}

// 显示登录模态框
function showLoginModal() {
    document.getElementById('login-modal').classList.remove('hidden');
    document.getElementById('login-error').classList.add('hidden');
}

// 隐藏登录模态框
function hideLoginModal() {
    document.getElementById('login-modal').classList.add('hidden');
}

// 用户登录
async function login() {
    const identifier = document.getElementById('login-identifier').value;
    const password = document.getElementById('login-password').value;
    
    if (!identifier || !password) {
        showLoginError('请填写用户名/邮箱和密码');
        return;
    }
    
    const result = await loginUser(identifier, password);
    
    if (result.success) {
        currentUser = result.data;
        
        // 保存用户信息到本地存储
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        
        // 更新界面
        updateUserInterface();
        hideLoginModal();
        
        // 清空表单
        document.getElementById('login-form').reset();
    } else {
        showLoginError(result.error);
    }
}

// 退出登录
function logout() {
    currentUser = null;
    localStorage.removeItem('currentUser');
    updateUserInterface();
}

// 显示登录错误
function showLoginError(message) {
    const errorDiv = document.getElementById('login-error');
    errorDiv.textContent = message;
    errorDiv.classList.remove('hidden');
}

// 获取当前用户
function getCurrentUser() {
    return currentUser;
}

// 检查是否已登录
function isLoggedIn() {
    return currentUser !== null;
}

// 更新本地用户信息
function updateLocalUserInfo(userInfo) {
    if (currentUser) {
        currentUser = { ...currentUser, ...userInfo };
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
    }
}

// 绑定认证相关事件
function bindAuthEvents() {
    // 登录按钮
    document.getElementById('login-btn').addEventListener('click', showLoginModal);
    
    // 登录表单提交
    document.getElementById('login-form').addEventListener('submit', function(e) {
        e.preventDefault();
        login();
    });
    
    // 退出登录按钮
    const logoutBtn = document.querySelector('button[onclick="logout()"]');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
}

// 导出认证函数
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        checkLoginStatus,
        updateUserInterface,
        showLoginModal,
        hideLoginModal,
        login,
        logout,
        showLoginError,
        getCurrentUser,
        isLoggedIn,
        updateLocalUserInfo,
        bindAuthEvents
    };
}

// 暴露到全局作用域（用于浏览器环境）
if (typeof window !== 'undefined') {
    window.checkLoginStatus = checkLoginStatus;
    window.updateUserInterface = updateUserInterface;
    window.showLoginModal = showLoginModal;
    window.hideLoginModal = hideLoginModal;
    window.login = login;
    window.logout = logout;
    window.showLoginError = showLoginError;
    window.getCurrentUser = getCurrentUser;
    window.isLoggedIn = isLoggedIn;
    window.updateLocalUserInfo = updateLocalUserInfo;
    window.bindAuthEvents = bindAuthEvents;
}
