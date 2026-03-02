// Shopping_Date 布局层：侧边栏下拉菜单

function toggleDropdown(element) {
    const dropdown = element;
    const isExpanded = dropdown.classList.contains('expanded');

    document.querySelectorAll('.nav-item-dropdown').forEach(item => {
        if (item !== dropdown) {
            item.classList.remove('expanded', 'active');
        }
    });

    if (!isExpanded) {
        dropdown.classList.add('expanded', 'active');
    }
}

function expandDropdown(dropdown) {
    if (dropdown && dropdown.classList.contains('nav-item-dropdown')) {
        document.querySelectorAll('.nav-item-dropdown').forEach(item => {
            if (item !== dropdown) {
                item.classList.remove('expanded', 'active');
            }
        });
        dropdown.classList.add('expanded', 'active');
    }
}

function ensureDropdownExpanded() {
    const dropdown = document.querySelector('.nav-item-dropdown');
    if (dropdown) {
        expandDropdown(dropdown);
    }
}

window.toggleDropdown = toggleDropdown;
window.expandDropdown = expandDropdown;
window.ensureDropdownExpanded = ensureDropdownExpanded;
