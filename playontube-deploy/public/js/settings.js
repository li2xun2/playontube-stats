// 用户设置管理模块

// 显示邮件设置模态框
async function showEmailSettings() {
    if (!getCurrentUser()) {
        alert('请先登录');
        return;
    }
    
    try {
        // 获取用户当前的邮件设置
        const result = await getUserInfo(getCurrentUser().id);
        if (result.success) {
            const user = result.data;
            
            // 填充表单
            document.getElementById('notification-email').value = user.notification_email || '';
            document.getElementById('email-notifications-enabled').checked = user.email_notifications_enabled || false;
        }
    } catch (error) {
        console.error('获取用户设置失败:', error);
    }
    
    document.getElementById('email-settings-modal').classList.remove('hidden');
    document.getElementById('email-settings-error').classList.add('hidden');
    document.getElementById('email-settings-success').classList.add('hidden');
}

// 隐藏邮件设置模态框
function hideEmailSettings() {
    document.getElementById('email-settings-modal').classList.add('hidden');
}

// 保存邮件设置
async function saveEmailSettings() {
    if (!getCurrentUser()) {
        showEmailSettingsError('请先登录');
        return;
    }
    
    const notificationEmail = document.getElementById('notification-email').value;
    const emailNotificationsEnabled = document.getElementById('email-notifications-enabled').checked;
    
    const result = await saveEmailSettings(
        getCurrentUser().id, 
        notificationEmail, 
        emailNotificationsEnabled
    );
    
    if (result.success) {
        showEmailSettingsSuccess('邮件设置保存成功');
        
        // 更新本地用户信息
        updateLocalUserInfo({
            notification_email: notificationEmail,
            email_notifications_enabled: emailNotificationsEnabled
        });
    } else {
        showEmailSettingsError(result.error);
    }
}

// 发送测试邮件
async function testEmailNotification() {
    if (!getCurrentUser()) {
        showEmailSettingsError('请先登录');
        return;
    }
    
    const notificationEmail = document.getElementById('notification-email').value;
    if (!notificationEmail) {
        showEmailSettingsError('请先设置通知邮箱');
        return;
    }
    
    const result = await sendTestEmail(notificationEmail);
    
    if (result.success) {
        showEmailSettingsSuccess('测试邮件发送成功，请检查邮箱');
    } else {
        showEmailSettingsError(result.error);
    }
}

// 显示邮件设置错误
function showEmailSettingsError(message) {
    const errorDiv = document.getElementById('email-settings-error');
    errorDiv.textContent = message;
    errorDiv.classList.remove('hidden');
    document.getElementById('email-settings-success').classList.add('hidden');
}

// 显示邮件设置成功
function showEmailSettingsSuccess(message) {
    const successDiv = document.getElementById('email-settings-success');
    successDiv.textContent = message;
    successDiv.classList.remove('hidden');
    document.getElementById('email-settings-error').classList.add('hidden');
}

// 修改密码
async function changePassword() {
    if (!getCurrentUser()) {
        showEmailSettingsError('请先登录');
        return;
    }
    
    const currentPassword = document.getElementById('current-password').value;
    const newPassword = document.getElementById('new-password').value;
    const confirmPassword = document.getElementById('confirm-password').value;
    
    if (!currentPassword || !newPassword || !confirmPassword) {
        showEmailSettingsError('请填写所有密码字段');
        return;
    }
    
    if (newPassword.length < 6) {
        showEmailSettingsError('新密码长度至少6位');
        return;
    }
    
    if (newPassword !== confirmPassword) {
        showEmailSettingsError('两次输入的新密码不一致');
        return;
    }
    
    const result = await changeUserPassword(getCurrentUser().id, currentPassword, newPassword);
    
    if (result.success) {
        showEmailSettingsSuccess('密码修改成功');
        // 清空表单
        document.getElementById('password-change-form').reset();
    } else {
        showEmailSettingsError(result.error);
    }
}

// 绑定设置相关事件
function bindSettingsEvents() {
    // 邮件设置按钮
    const emailSettingsBtn = document.querySelector('button[onclick="showEmailSettings()"]');
    if (emailSettingsBtn) {
        emailSettingsBtn.addEventListener('click', showEmailSettings);
    }
    
    // 邮件设置表单提交
    document.getElementById('email-settings-form').addEventListener('submit', function(e) {
        e.preventDefault();
        saveEmailSettings();
    });
    
    // 密码修改表单提交
    document.getElementById('password-change-form').addEventListener('submit', function(e) {
        e.preventDefault();
        changePassword();
    });
}

// 导出设置函数
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        showEmailSettings,
        hideEmailSettings,
        saveEmailSettings,
        testEmailNotification,
        showEmailSettingsError,
        showEmailSettingsSuccess,
        changePassword,
        bindSettingsEvents
    };
}

// 暴露到全局作用域（用于浏览器环境）
if (typeof window !== 'undefined') {
    window.showEmailSettings = showEmailSettings;
    window.hideEmailSettings = hideEmailSettings;
    window.saveEmailSettings = saveEmailSettings;
    window.testEmailNotification = testEmailNotification;
    window.showEmailSettingsError = showEmailSettingsError;
    window.showEmailSettingsSuccess = showEmailSettingsSuccess;
    window.changePassword = changePassword;
    window.bindSettingsEvents = bindSettingsEvents;
}
