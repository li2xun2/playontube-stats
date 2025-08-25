// 数据库管理模块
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
            console.log('数据库连接状态:', this.isConnected);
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
            console.log('数据库未连接，跳过上传');
            return false;
        }
        
        try {
            const response = await this.makeRequest('POST', '/stats', stats);
            console.log('数据上传成功:', response);
            return true;
        } catch (error) {
            console.error('数据上传失败:', error);
            this.retryUpload(stats);
            return false;
        }
    }
    
    // 重试上传
    async retryUpload(stats) {
        if (this.retryCount < this.maxRetries) {
            this.retryCount++;
            console.log(`重试上传数据 (${this.retryCount}/${this.maxRetries})`);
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
        return new Promise((resolve, reject) => {
            const url = `${this.apiUrl}${endpoint}`;
            
            // 使用油猴的 GM_xmlhttpRequest
            GM_xmlhttpRequest({
                method: method,
                url: url,
                headers: {
                    'Content-Type': 'application/json',
                },
                data: data ? JSON.stringify(data) : null,
                onload: function(response) {
                    try {
                        const result = JSON.parse(response.responseText);
                        resolve(result);
                    } catch (error) {
                        resolve(response.responseText);
                    }
                },
                onerror: function(error) {
                    reject(error);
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
                console.log('批量数据上传成功:', response);
                this.clearLocalData();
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

// 将类暴露到全局作用域，供主脚本使用
window.DatabaseManager = DatabaseManager;
