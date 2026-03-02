// Admin_GL 布局层：Toast 通知

function showToast(message, type = 'info', duration = 3000) {
    const container = document.getElementById('toastContainer');
    if (!container) {
        console.error('Toast 容器未找到');
        return;
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const icons = {
        success: '✓',
        error: '✕',
        warning: '⚠',
        info: 'ℹ'
    };

    const actualDuration = type === 'error' ? 5000 : duration;

    toast.innerHTML = `
        <span class="toast-icon">${icons[type] || icons.info}</span>
        <span class="toast-content">${message}</span>
        <button class="toast-close" onclick="removeToast(this)">&times;</button>
        ${actualDuration > 0 ? `<div class="toast-progress" data-duration="${actualDuration}"></div>` : ''}
    `;

    container.appendChild(toast);

    const progressBar = toast.querySelector('.toast-progress');
    if (progressBar) {
        progressBar.style.animationDuration = `${actualDuration}ms`;
    }

    if (actualDuration > 0) {
        setTimeout(() => {
            removeToast(toast.querySelector('.toast-close'));
        }, actualDuration);
    }

    return toast;
}

function removeToast(closeBtn) {
    const toast = closeBtn.closest('.toast');
    if (toast) {
        toast.classList.add('fade-out');
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    }
}

window.showToast = showToast;
window.removeToast = removeToast;
