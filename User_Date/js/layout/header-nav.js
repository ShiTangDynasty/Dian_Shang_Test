// User_Date 布局层：头部导航与滚动高亮

function scrollToSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) {
        const headerHeight = document.querySelector('.header').offsetHeight;
        const sectionTop = section.offsetTop - headerHeight - 20;

        window.scrollTo({
            top: sectionTop,
            behavior: 'smooth'
        });

        updateNavActive(sectionId);
    }
}

function updateNavActive(activeId) {
    const navItems = document.querySelectorAll('.main-nav .nav-item');
    navItems.forEach(item => {
        item.classList.remove('active');
        const href = item.getAttribute('href');
        if (href === `#${activeId}`) {
            item.classList.add('active');
        }
    });
}

function handleScroll() {
    const sections = ['home', 'categories', 'recommendations'];
    const headerHeight = document.querySelector('.header').offsetHeight;
    const scrollPosition = window.scrollY + headerHeight + 100;

    for (let i = sections.length - 1; i >= 0; i--) {
        const section = document.getElementById(sections[i]);
        if (section && scrollPosition >= section.offsetTop) {
            updateNavActive(sections[i]);
            break;
        }
    }
}

window.scrollToSection = scrollToSection;
window.updateNavActive = updateNavActive;
window.handleScroll = handleScroll;
