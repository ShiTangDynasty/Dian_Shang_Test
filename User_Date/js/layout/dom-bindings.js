// User_Date 布局层：通用 DOM 点击绑定

function addButtonClickListeners() {
    document.querySelectorAll('.logo[onclick]').forEach(logo => {
        logo.removeAttribute('onclick');
        logo.addEventListener('click', function () {
            showToast('正在返回首页...', 'info', '跳转中');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 300);
        });
    });

    document.querySelectorAll('button:not([onclick])').forEach(button => {
        if (button.textContent.trim() && !button.classList.contains('toast-close')) {
            button.addEventListener('click', function () {
                const buttonText = button.textContent.trim();
                if (buttonText && buttonText !== '×' && buttonText.length > 0) {
                    showToast(`已点击"${buttonText}"按钮`, 'info', '操作提示');
                }
            });
        }
    });

    document.querySelectorAll('a[href]:not([href^="#"]):not([href^="javascript:"]):not(.nav-item)').forEach(link => {
        if (link.textContent.trim()) {
            link.addEventListener('click', function () {
                const linkText = link.textContent.trim();
                if (linkText && linkText.length > 0) {
                    showToast(`正在跳转到"${linkText}"...`, 'info', '跳转中');
                }
            });
        }
    });

    document.body.addEventListener('click', function (e) {
        const productCard = e.target.closest('.product-card');
        if (productCard && !productCard.dataset.toastAdded) {
            productCard.dataset.toastAdded = 'true';
            const productName = productCard.querySelector('.product-name')?.textContent;
            if (productName) {
                showToast(`正在查看"${productName}"...`, 'info', '跳转中');
            }
        }
    });
}

window.addButtonClickListeners = addButtonClickListeners;
