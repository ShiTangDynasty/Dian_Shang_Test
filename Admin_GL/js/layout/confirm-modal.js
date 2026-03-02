// Admin_GL 布局层：确认弹窗

let confirmResolve = null;

function showConfirmDialog(options = {}, message = '确定要执行此操作吗？', onConfirm = null) {
    let title, confirmText, cancelText, confirmType, callback;

    if (typeof options === 'string') {
        title = options;
        confirmText = '确认';
        cancelText = '取消';
        confirmType = 'danger';
        callback = onConfirm;
    } else {
        const opts = options || {};
        title = opts.title || '确认操作';
        message = opts.message || '确定要执行此操作吗？';
        confirmText = opts.confirmText || '确认';
        cancelText = opts.cancelText || '取消';
        confirmType = opts.confirmType || 'primary';
        callback = opts.onConfirm || null;
    }

    const modal = document.getElementById('confirmModal');
    const titleEl = document.getElementById('confirmModalTitle');
    const messageEl = document.getElementById('confirmModalMessage');
    const confirmBtn = document.getElementById('confirmModalConfirm');
    const cancelBtn = document.getElementById('confirmModalCancel');

    if (!modal || !titleEl || !messageEl || !confirmBtn || !cancelBtn) {
        console.error('确认弹窗元素未找到');
        return Promise.resolve(false);
    }

    titleEl.textContent = title;
    messageEl.textContent = message;
    confirmBtn.textContent = confirmText;
    cancelBtn.textContent = cancelText;
    confirmBtn.className = `btn btn-${confirmType === 'danger' ? 'danger' : 'primary'}`;

    if (callback) {
        window._confirmModalCallback = callback;
    } else {
        window._confirmModalCallback = null;
    }

    modal.classList.remove('is-hidden');
    modal.classList.add('is-flex');

    return new Promise((resolve) => {
        confirmResolve = resolve;
    });
}

function closeConfirmModal() {
    const modal = document.getElementById('confirmModal');
    if (modal) {
        modal.classList.remove('is-flex');
        modal.classList.add('is-hidden');
    }
    if (confirmResolve) {
        confirmResolve(false);
        confirmResolve = null;
    }
}

function handleConfirmAction() {
    const callback = window._confirmModalCallback;
    if (callback && typeof callback === 'function') {
        Promise.resolve().then(() => callback());
    }

    if (confirmResolve) {
        confirmResolve(true);
        confirmResolve = null;
    }

    window._confirmModalCallback = null;

    const modal = document.getElementById('confirmModal');
    if (modal) {
        modal.classList.remove('is-flex');
        modal.classList.add('is-hidden');
    }
}

const showConfirmModal = showConfirmDialog;

window.showConfirmDialog = showConfirmDialog;
window.showConfirmModal = showConfirmModal;
window.closeConfirmModal = closeConfirmModal;
window.handleConfirmAction = handleConfirmAction;
