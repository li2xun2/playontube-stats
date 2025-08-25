// 分页管理模块

// 分页相关变量
let currentPage = CONFIG.DEFAULT_CURRENT_PAGE;
let pageSize = CONFIG.DEFAULT_PAGE_SIZE;
let totalRecords = 0;
let allData = [];

// 渲染当前页数据
function renderCurrentPage() {
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const pageData = allData.slice(startIndex, endIndex);
    
    const tableBody = document.getElementById('data-table');
    
    // 使用 DocumentFragment 优化性能
    const fragment = document.createDocumentFragment();
    
    if (pageData.length > 0) {
        pageData.forEach(item => {
            const row = document.createElement('tr');
            row.className = 'hover:bg-gray-50';
            row.innerHTML = `
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${formatDate(item.date)}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${item.user_display_name || item.user_username || '未登录'}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-blue-600 font-medium">${formatNumber(item.today_videos || 0)}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-medium">${formatNumber(item.today_ads || 0)}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-purple-600 font-medium">${formatNumber(item.total_videos || 0)}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-orange-600 font-medium">${formatNumber(item.total_ads || 0)}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${formatTime(item.timestamp)}</td>
            `;
            fragment.appendChild(row);
        });
    } else {
        const row = document.createElement('tr');
        row.innerHTML = '<td colspan="7" class="px-6 py-4 text-center text-gray-500">暂无数据</td>';
        fragment.appendChild(row);
    }
    
    // 清空并一次性添加所有行
    tableBody.innerHTML = '';
    tableBody.appendChild(fragment);
}

// 更新分页信息
function updatePagination() {
    const totalPages = Math.ceil(totalRecords / pageSize);
    
    document.getElementById('total-count').textContent = totalRecords;
    document.getElementById('current-page').textContent = currentPage;
    document.getElementById('total-pages').textContent = totalPages;
    
    // 更新按钮状态
    document.getElementById('prev-page').disabled = currentPage <= 1;
    document.getElementById('next-page').disabled = currentPage >= totalPages;
    
    // 更新跳转输入框的最大值
    document.getElementById('jump-page').max = totalPages;
}

// 上一页
function prevPage() {
    if (currentPage > 1) {
        currentPage--;
        renderCurrentPage();
        updatePagination();
    }
}

// 下一页
function nextPage() {
    const totalPages = Math.ceil(totalRecords / pageSize);
    if (currentPage < totalPages) {
        currentPage++;
        renderCurrentPage();
        updatePagination();
    }
}

// 跳转到指定页
function jumpToPage(page) {
    const totalPages = Math.ceil(totalRecords / pageSize);
    if (page >= 1 && page <= totalPages) {
        currentPage = page;
        renderCurrentPage();
        updatePagination();
    }
}

// 设置分页数据
function setPaginationData(data) {
    allData = data || [];
    totalRecords = allData.length;
    currentPage = CONFIG.DEFAULT_CURRENT_PAGE;
    
    // 更新分页信息
    updatePagination();
    
    // 渲染当前页数据
    renderCurrentPage();
}

// 更新页面大小
function updatePageSize(newPageSize) {
    pageSize = newPageSize;
    currentPage = CONFIG.DEFAULT_CURRENT_PAGE; // 重置到第一页
    updatePagination();
    renderCurrentPage();
}

// 重置分页
function resetPagination() {
    currentPage = CONFIG.DEFAULT_CURRENT_PAGE;
    pageSize = CONFIG.DEFAULT_PAGE_SIZE;
    allData = [];
    totalRecords = 0;
    updatePagination();
    renderCurrentPage();
}

// 绑定分页事件
function bindPaginationEvents() {
    // 上一页按钮
    document.getElementById('prev-page').addEventListener('click', prevPage);
    
    // 下一页按钮
    document.getElementById('next-page').addEventListener('click', nextPage);
    
    // 跳转按钮
    document.getElementById('jump-btn').addEventListener('click', function() {
        const page = parseInt(document.getElementById('jump-page').value);
        jumpToPage(page);
    });
    
    // 页面大小改变
    document.getElementById('page-size').addEventListener('change', function() {
        updatePageSize(parseInt(this.value));
    });
    
    // 跳转输入框回车事件
    document.getElementById('jump-page').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            const page = parseInt(this.value);
            jumpToPage(page);
        }
    });
}

// 导出分页函数
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        renderCurrentPage,
        updatePagination,
        prevPage,
        nextPage,
        jumpToPage,
        setPaginationData,
        updatePageSize,
        resetPagination,
        bindPaginationEvents
    };
}

// 暴露到全局作用域（用于浏览器环境）
if (typeof window !== 'undefined') {
    window.renderCurrentPage = renderCurrentPage;
    window.updatePagination = updatePagination;
    window.prevPage = prevPage;
    window.nextPage = nextPage;
    window.jumpToPage = jumpToPage;
    window.setPaginationData = setPaginationData;
    window.updatePageSize = updatePageSize;
    window.resetPagination = resetPagination;
    window.bindPaginationEvents = bindPaginationEvents;
}
