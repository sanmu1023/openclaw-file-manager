// Web文件管理系统 - 前端逻辑

// 全局变量
let currentPath = '';
let currentFiles = [];
let sortBy = 'name';
let sortOrder = 'asc';

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    loadFiles();
});

// 加载文件列表
async function loadFiles() {
    const loadingEl = document.getElementById('file-list');
    loadingEl.innerHTML = '<tr><td colspan="5" class="loading"><i class="fas fa-spinner fa-spin"></i> 加载中...</td></tr>';
    
    try {
        const url = `/api/files?path=${encodeURIComponent(currentPath)}&sort_by=${sortBy}&order=${sortOrder}`;
        const response = await fetch(url);
        if (!response.ok) throw new Error('加载失败');
        
        currentFiles = await response.json();
        renderFiles();
        updatePathNav();
        updateStatus();
    } catch (error) {
        loadingEl.innerHTML = `<tr><td colspan="5" class="loading" style="color: var(--danger-color);">错误: ${error.message}</td></tr>`;
    }
}

// 渲染文件列表
function renderFiles() {
    const tbody = document.getElementById('file-list');
    
    if (currentFiles.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="5">
                    <div class="empty-state">
                        <i class="fas fa-folder-open"></i>
                        <p>该目录为空</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = currentFiles.map(file => `
        <tr>
            <td class="col-icon">
                <span class="file-icon ${getFileIconClass(file)}">
                    <i class="${getFileIcon(file)}"></i>
                </span>
            </td>
            <td class="col-name">
                <span class="file-name" onclick="${file.is_dir ? 'enterDirectory(\'' + file.path + '\')' : ''}">
                    ${escapeHtml(file.name)}
                </span>
            </td>
            <td class="col-size">${file.is_dir ? '-' : formatSize(file.size)}</td>
            <td class="col-time">${formatDate(file.modified)}</td>
            <td class="col-actions">
                <div class="action-btns">
                    ${!file.is_dir ? `
                        <button class="action-btn copy" onclick="copyFile('${escapeAttr(file.path)}', '${escapeAttr(file.name)}')">
                            <i class="fas fa-copy"></i> 复制
                        </button>
                    ` : ''}
                    <button class="action-btn move" onclick="moveFile('${escapeAttr(file.path)}', '${escapeAttr(file.name)}')">
                        <i class="fas fa-move"></i> 移动
                    </button>
                    <button class="action-btn rename" onclick="renameFile('${escapeAttr(file.path)}', '${escapeAttr(file.name)}')">
                        <i class="fas fa-edit"></i> 重命名
                    </button>
                    <button class="action-btn delete" onclick="deleteFile('${escapeAttr(file.path)}', '${escapeAttr(file.name)}', ${file.is_dir})">
                        <i class="fas fa-trash"></i> 删除
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// 获取文件图标类
function getFileIconClass(file) {
    if (file.is_dir) return 'folder';
    
    const ext = file.name.split('.').pop().toLowerCase();
    const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp'];
    const docExts = ['doc', 'docx', 'pdf', 'txt', 'md', 'xls', 'xlsx', 'ppt', 'pptx'];
    const archiveExts = ['zip', 'rar', '7z', 'tar', 'gz'];
    
    if (imageExts.includes(ext)) return 'image';
    if (docExts.includes(ext)) return 'document';
    if (archiveExts.includes(ext)) return 'archive';
    return 'file';
}

// 获取文件图标
function getFileIcon(file) {
    if (file.is_dir) return 'fas fa-folder';
    
    const ext = file.name.split('.').pop().toLowerCase();
    const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg', 'webp'];
    const docExts = ['doc', 'docx', 'pdf', 'txt', 'md', 'xls', 'xlsx', 'ppt', 'pptx'];
    const archiveExts = ['zip', 'rar', '7z', 'tar', 'gz'];
    const videoExts = ['mp4', 'avi', 'mov', 'wmv', 'flv'];
    const audioExts = ['mp3', 'wav', 'flac', 'aac', 'ogg'];
    
    if (imageExts.includes(ext)) return 'fas fa-image';
    if (docExts.includes(ext)) return 'fas fa-file-alt';
    if (archiveExts.includes(ext)) return 'fas fa-file-archive';
    if (videoExts.includes(ext)) return 'fas fa-video';
    if (audioExts.includes(ext)) return 'fas fa-music';
    return 'fas fa-file';
}

// 进入目录
function enterDirectory(path) {
    currentPath = path;
    loadFiles();
}

// 返回上级目录
function goUp() {
    if (!currentPath) return;
    const parts = currentPath.split('/');
    parts.pop();
    currentPath = parts.join('/');
    loadFiles();
}

// 刷新
function refreshFiles() {
    loadFiles();
}

// 排序
function changeSort() {
    sortBy = document.getElementById('sort-select').value;
    sortOrder = document.getElementById('order-select').value;
    loadFiles();
}

// 更新路径导航
function updatePathNav() {
    const nav = document.getElementById('path-nav');
    const parts = currentPath ? currentPath.split('/') : [];
    
    let html = '<span class="breadcrumb-item" onclick="navigateTo(\'\')">根目录</span>';
    let path = '';
    
    parts.forEach((part, index) => {
        path += (path ? '/' : '') + part;
        html += `<span class="breadcrumb-item" onclick="navigateTo('${escapeAttr(path)}')">${escapeHtml(part)}</span>`;
    });
    
    nav.innerHTML = html;
}

// 导航到指定路径
function navigateTo(path) {
    currentPath = path;
    loadFiles();
}

// 更新状态栏
function updateStatus() {
    const fileCount = currentFiles.filter(f => !f.is_dir).length;
    const dirCount = currentFiles.filter(f => f.is_dir).length;
    document.getElementById('file-count').textContent = `文件: ${fileCount} | 目录: ${dirCount}`;
    document.getElementById('status-text').textContent = '就绪';
}

// ============ 文件操作 ============

// 复制文件
function copyFile(path, name) {
    showModal('复制文件', `
        <div class="form-group">
            <label>源文件</label>
            <input type="text" value="${name}" disabled>
        </div>
        <div class="form-group">
            <label>目标路径</label>
            <input type="text" id="copy-dest" placeholder="请输入目标路径（包含文件名）" value="${currentPath ? currentPath + '/' : ''}">
        </div>
        <div class="form-actions">
            <button class="btn" onclick="closeModal()">取消</button>
            <button class="btn btn-primary" onclick="confirmCopy('${escapeAttr(path)}')">复制</button>
        </div>
    `);
}

async function confirmCopy(source) {
    const destination = document.getElementById('copy-dest').value;
    if (!destination) {
        alert('请输入目标路径');
        return;
    }
    
    try {
        const response = await fetch('/api/files/copy', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({source, destination})
        });
        
        const result = await response.json();
        if (result.success) {
            closeModal();
            loadFiles();
            showStatus('复制成功');
        } else {
            alert('复制失败: ' + result.detail);
        }
    } catch (error) {
        alert('复制失败: ' + error.message);
    }
}

// 移动文件
function moveFile(path, name) {
    showModal('移动文件', `
        <div class="form-group">
            <label>源文件</label>
            <input type="text" value="${name}" disabled>
        </div>
        <div class="form-group">
            <label>目标路径</label>
            <input type="text" id="move-dest" placeholder="请输入目标路径（包含文件名）" value="${currentPath ? currentPath + '/' : ''}">
        </div>
        <div class="form-actions">
            <button class="btn" onclick="closeModal()">取消</button>
            <button class="btn btn-primary" onclick="confirmMove('${escapeAttr(path)}')">移动</button>
        </div>
    `);
}

async function confirmMove(source) {
    const destination = document.getElementById('move-dest').value;
    if (!destination) {
        alert('请输入目标路径');
        return;
    }
    
    try {
        const response = await fetch('/api/files/move', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({source, destination})
        });
        
        const result = await response.json();
        if (result.success) {
            closeModal();
            loadFiles();
            showStatus('移动成功');
        } else {
            alert('移动失败: ' + result.detail);
        }
    } catch (error) {
        alert('移动失败: ' + error.message);
    }
}

// 重命名文件
function renameFile(path, name) {
    showModal('重命名文件', `
        <div class="form-group">
            <label>原名称</label>
            <input type="text" value="${name}" disabled>
        </div>
        <div class="form-group">
            <label>新名称</label>
            <input type="text" id="rename-new" placeholder="请输入新名称" value="${name}">
        </div>
        <div class="form-actions">
            <button class="btn" onclick="closeModal()">取消</button>
            <button class="btn btn-primary" onclick="confirmRename('${escapeAttr(path)}')">重命名</button>
        </div>
    `);
}

async function confirmRename(source) {
    const newName = document.getElementById('rename-new').value;
    if (!newName) {
        alert('请输入新名称');
        return;
    }
    
    try {
        const response = await fetch('/api/files/rename', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({source, new_name: newName})
        });
        
        const result = await response.json();
        if (result.success) {
            closeModal();
            loadFiles();
            showStatus('重命名成功');
        } else {
            alert('重命名失败: ' + result.detail);
        }
    } catch (error) {
        alert('重命名失败: ' + error.message);
    }
}

// 删除文件
function deleteFile(path, name, isDir) {
    const type = isDir ? '目录' : '文件';
    showModal('确认删除', `
        <p class="confirm-text">
            确定要删除<span class="highlight">${type}</span> "<strong>${escapeHtml(name)}</strong>" 吗？<br>
            <small style="color: var(--danger-color);">此操作不可撤销！</small>
        </p>
        <div class="form-actions">
            <button class="btn" onclick="closeModal()">取消</button>
            <button class="btn btn-danger" onclick="confirmDelete('${escapeAttr(path)}')">删除</button>
        </div>
    `);
}

async function confirmDelete(path) {
    try {
        const response = await fetch('/api/files/delete', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({path})
        });
        
        const result = await response.json();
        if (result.success) {
            closeModal();
            loadFiles();
            showStatus('删除成功');
        } else {
            alert('删除失败: ' + result.detail);
        }
    } catch (error) {
        alert('删除失败: ' + error.message);
    }
}

// ============ 统计功能 ============

let sizeChart = null;
let typeChart = null;

async function showStatsModal() {
    document.getElementById('stats-modal').classList.add('active');
    
    try {
        const response = await fetch(`/api/files/stats?path=${encodeURIComponent(currentPath)}`);
        const stats = await response.json();
        
        document.getElementById('stat-files').textContent = stats.total_files;
        document.getElementById('stat-dirs').textContent = stats.total_dirs;
        document.getElementById('stat-size').textContent = formatSize(stats.total_size);
        
        renderCharts(stats);
    } catch (error) {
        alert('加载统计失败: ' + error.message);
    }
}

function closeStatsModal() {
    document.getElementById('stats-modal').classList.remove('active');
}

function renderCharts(stats) {
    // 大小分布饼图
    const sizeData = Object.entries(stats.ext_stats)
        .map(([ext, data]) => ({name: ext, value: data.size}))
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);
    
    if (sizeChart) sizeChart.dispose();
    sizeChart = echarts.init(document.getElementById('chart-size'));
    sizeChart.setOption({
        title: {text: '文件大小分布', left: 'center'},
        tooltip: {trigger: 'item', formatter: p => `${p.name}: ${formatSize(p.value)}`},
        series: [{
            type: 'pie',
            radius: '60%',
            data: sizeData,
            emphasis: {itemStyle: {shadowBlur: 10, shadowOffsetX: 0, shadowColor: 'rgba(0, 0, 0, 0.5)'}}
        }]
    });
    
    // 类型分布饼图
    const typeData = Object.entries(stats.ext_stats)
        .map(([ext, data]) => ({name: ext, value: data.count}))
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);
    
    if (typeChart) typeChart.dispose();
    typeChart = echarts.init(document.getElementById('chart-type'));
    typeChart.setOption({
        title: {text: '文件类型统计', left: 'center'},
        tooltip: {trigger: 'item', formatter: p => `${p.name}: ${p.value} 个`},
        series: [{
            type: 'pie',
            radius: '60%',
            data: typeData,
            emphasis: {itemStyle: {shadowBlur: 10, shadowOffsetX: 0, shadowColor: 'rgba(0, 0, 0, 0.5)'}}
        }]
    });
}

// ============ 工具函数 ============

function showModal(title, content) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = content;
    document.getElementById('modal').classList.add('active');
}

function closeModal() {
    document.getElementById('modal').classList.remove('active');
}

function showStatus(text) {
    document.getElementById('status-text').textContent = text;
    setTimeout(() => {
        document.getElementById('status-text').textContent = '就绪';
    }, 3000);
}

function formatSize(bytes) {
    if (bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(2) + ' ' + units[i];
}

function formatDate(timestamp) {
    const date = new Date(timestamp * 1000);
    return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function escapeAttr(text) {
    return text.replace(/'/g, "\\'").replace(/\\/g, '\\\\');
}

// 点击模态框外部关闭
document.getElementById('modal').addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        closeModal();
    }
});

document.getElementById('stats-modal').addEventListener('click', (e) => {
    if (e.target.classList.contains('modal')) {
        closeStatsModal();
    }
});

// 窗口大小改变时重新渲染图表
window.addEventListener('resize', () => {
    if (sizeChart) sizeChart.resize();
    if (typeChart) typeChart.resize();
});
