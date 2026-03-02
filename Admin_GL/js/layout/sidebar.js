// Admin_GL 布局层：侧边栏子菜单

function createSidebarNavLink(href, icon, text) {
    const link = document.createElement('a');
    link.href = href;
    link.className = 'nav-item';

    const iconSpan = document.createElement('span');
    iconSpan.className = 'nav-icon';
    iconSpan.textContent = icon;

    const textSpan = document.createElement('span');
    textSpan.className = 'nav-text';
    textSpan.textContent = text;

    link.appendChild(iconSpan);
    link.appendChild(textSpan);

    return link;
}

function getNavContainer(node) {
    if (!node) return null;
    return node.closest('.nav-item-wrapper') || node;
}

function insertAfter(referenceNode, newNode) {
    if (!referenceNode || !referenceNode.parentNode) return;
    referenceNode.parentNode.insertBefore(newNode, referenceNode.nextSibling);
}

function normalizeSidebarNavigation() {
    const sidebarNav = document.querySelector('.sidebar-nav');
    if (!sidebarNav) return;

    const merchantLink = sidebarNav.querySelector('#nav-merchants, .nav-item.has-submenu[href="merchant-account.html"]');
    const merchantContainer = getNavContainer(merchantLink);

    let productsLink = sidebarNav.querySelector('.nav-item[href="products.html"]');
    if (!productsLink) {
        productsLink = createSidebarNavLink('products.html', '📦', '商品管理');

        if (merchantContainer) {
            insertAfter(merchantContainer, productsLink);
        } else {
            sidebarNav.appendChild(productsLink);
        }
    }

    const productsText = productsLink.querySelector('.nav-text');
    if (productsText) {
        productsText.textContent = '商品管理';
    }

    let categoriesLink = sidebarNav.querySelector('.nav-item[href="categories.html"]');
    if (!categoriesLink) {
        categoriesLink = createSidebarNavLink('categories.html', '📁', '分类管理');

        const reviewsContainer = getNavContainer(sidebarNav.querySelector('.nav-item[href="reviews.html"]'));
        const salesContainer = getNavContainer(sidebarNav.querySelector('.nav-item[href="sales.html"]'));
        const productsContainer = getNavContainer(productsLink);
        const insertPoint = reviewsContainer || salesContainer || productsContainer;

        if (insertPoint) {
            insertAfter(insertPoint, categoriesLink);
        } else {
            sidebarNav.appendChild(categoriesLink);
        }
    }

    const categoriesText = categoriesLink.querySelector('.nav-text');
    if (categoriesText) {
        categoriesText.textContent = '分类管理';
    }
}

function initSidebarSubmenu() {
    const submenuParents = document.querySelectorAll('.nav-item.has-submenu');

    submenuParents.forEach(parent => {
        parent.addEventListener('click', function (e) {
            e.preventDefault();
            const submenu = this.nextElementSibling;
            if (!submenu || !submenu.classList.contains('submenu')) return;

            const isExpanded = submenu.classList.contains('expanded');

            document.querySelectorAll('.submenu').forEach(menu => {
                menu.classList.remove('expanded');
            });
            document.querySelectorAll('.nav-item.has-submenu').forEach(item => {
                item.classList.remove('active');
            });

            if (!isExpanded) {
                submenu.classList.add('expanded');
                this.classList.add('active');
            }
        });
    });
}

function getCurrentPageName() {
    const path = window.location.pathname;
    const pageName = path.substring(path.lastIndexOf('/') + 1);
    return pageName.replace('.html', '');
}

function setSidebarActiveState() {
    const currentPage = getCurrentPageName();

    const pageToParentMap = {
        'merchants': 'merchants',
        'add-merchant': 'merchants',
        'edit-merchant': 'merchants',
        'merchant-account': 'merchants',
        'merchant-info': 'merchants',
        'products': 'products',
        'add-product': 'products',
        'edit-product': 'products'
    };

    const parentPage = pageToParentMap[currentPage];
    if (!parentPage) return;

    const parentLink = document.querySelector(`.nav-item.has-submenu[href="${parentPage}.html"]`);
    if (parentLink) {
        parentLink.classList.add('active');
        const submenu = parentLink.nextElementSibling;
        if (submenu && submenu.classList.contains('submenu')) {
            submenu.classList.add('expanded');
        }
    }

    const activeSubmenuItem = document.querySelector(`.submenu-item[data-page="${currentPage}"]`);
    if (activeSubmenuItem) {
        document.querySelectorAll('.submenu-item').forEach(item => {
            item.classList.remove('active');
        });
        activeSubmenuItem.classList.add('active');
    }
}

function initAdminSidebarLayout() {
    normalizeSidebarNavigation();
    initSidebarSubmenu();
    setSidebarActiveState();
}

window.createSidebarNavLink = createSidebarNavLink;
window.normalizeSidebarNavigation = normalizeSidebarNavigation;
window.initSidebarSubmenu = initSidebarSubmenu;
window.getCurrentPageName = getCurrentPageName;
window.setSidebarActiveState = setSidebarActiveState;
window.initAdminSidebarLayout = initAdminSidebarLayout;
