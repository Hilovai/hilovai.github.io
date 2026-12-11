const GITHUB_USER = "Hilovai";
const GITHUB_REPO = "hilovai.github.io";

window.rainEnabled = true;
let currentTab = 'home';
let isAnimating = false;
let currentTabController = null; 
let isAtMain = false; 

const introSection = document.getElementById('intro-section');
const mainSection = document.getElementById('main-section');
const sidebar = document.getElementById('sidebar');

mainSection.style.transform = 'translateY(100vh)';

// ================= 1. 起始页：动态问候语与视差 =================
function updateGreeting() {
    const hour = new Date().getHours();
    let text = "你好！";
    if (hour >= 0 && hour < 5) text = "凌晨了，快点睡觉吧。";
    else if (hour >= 5 && hour < 9) text = "早上好！";
    else if (hour >= 9 && hour < 12) text = "上午好！";
    else if (hour >= 12 && hour < 14) text = "中午好！";
    else if (hour >= 14 && hour < 18) text = "下午好！";
    else if (hour >= 18 && hour < 22) text = "晚上好！";
    else text = "夜深了，注意休息。";
    document.getElementById('greeting-text').innerText = text;
}

// 🌟 视差效果增强（除数从 60 改成 20，移动幅度更大）
document.addEventListener('mousemove', (e) => {
    if (isAtMain) return; 
    const bg = document.querySelector('.bg-wrapper');
    const x = (window.innerWidth / 2 - e.clientX) / 20; 
    const y = (window.innerHeight / 2 - e.clientY) / 20;
    bg.style.transform = `translate(${x}px, ${y}px)`;
});

// 滑动控制
function scrollToMain() {
    if (isAtMain || isAnimating) return;
    isAnimating = true; isAtMain = true;
    introSection.style.transition = 'transform 0.8s cubic-bezier(0.25, 1, 0.5, 1)';
    mainSection.style.transition = 'transform 0.8s cubic-bezier(0.25, 1, 0.5, 1)';
    introSection.style.transform = 'translateY(-100%)';
    mainSection.style.transform = 'translateY(0)';
    document.querySelector('.bg-wrapper').style.transform = 'translate(0, 0)';
    setTimeout(() => isAnimating = false, 800);
}

function scrollToTop() {
    if (!isAtMain || isAnimating) return;
    isAnimating = true; isAtMain = false;
    introSection.style.transition = 'transform 0.8s cubic-bezier(0.25, 1, 0.5, 1)';
    mainSection.style.transition = 'transform 0.8s cubic-bezier(0.25, 1, 0.5, 1)';
    introSection.style.transform = 'translateY(0)';
    mainSection.style.transform = 'translateY(100%)';
    setTimeout(() => isAnimating = false, 800);
}

// 滚轮与触屏
let touchStartY = 0;
window.addEventListener('wheel', (e) => {
    if (isAnimating) { e.preventDefault(); return; }
    if (!isAtMain) {
        if (e.deltaY > 0) { e.preventDefault(); scrollToMain(); }
    } else {
        const isListView = document.getElementById('list-view').style.display !== 'none';
        if (currentTab === 'home' && isListView) {
            const mc = document.querySelector('.main-content');
            if (mc.scrollTop <= 0 && e.deltaY < 0) { e.preventDefault(); scrollToTop(); }
        }
    }
}, { passive: false });

window.addEventListener('touchstart', (e) => { touchStartY = e.touches[0].clientY; }, { passive: false });
window.addEventListener('touchmove', (e) => {
    if (isAnimating) { e.preventDefault(); return; }
    const deltaY = touchStartY - e.touches[0].clientY;
    if (!isAtMain) {
        if (deltaY > 50) { e.preventDefault(); scrollToMain(); }
    } else {
        const isListView = document.getElementById('list-view').style.display !== 'none';
        if (currentTab === 'home' && isListView) {
            const mc = document.querySelector('.main-content');
            if (mc.scrollTop <= 0 && deltaY < -50) { e.preventDefault(); scrollToTop(); }
        }
    }
}, { passive: false });

// ================= 2. 设置面板 =================
const defaultSettings = { theme: 'dark', rain: true, color: '#7a89ff', opacity: '0.75' };
let currentSettings = JSON.parse(localStorage.getItem('hilovai_settings')) || { ...defaultSettings };
let tempSettings = { ...currentSettings };

function applySettings(settings, updateUI = false) {
    if (settings.theme === 'light') document.documentElement.setAttribute('data-theme', 'light');
    else document.documentElement.removeAttribute('data-theme');
    
    window.rainEnabled = settings.rain;
    if (updateUI) document.getElementById('rain-toggle').checked = settings.rain;

    // 将强调色和透明度分开处理！
    changeThemeColor(settings.color);
    changeOpacity(settings.opacity);
    
    if (updateUI) {
        document.getElementById('theme-color').value = settings.color;
        document.getElementById('opacity-slider').value = settings.opacity;
    }
}

function toggleSettings() {
    const modal = document.getElementById('settings-modal');
    if (!modal.classList.contains('show')) {
        tempSettings = { ...currentSettings };
        applySettings(tempSettings, true); 
    }
    modal.classList.toggle('show');
}

function toggleTheme() {
    tempSettings.theme = tempSettings.theme === 'light' ? 'dark' : 'light';
    applySettings(tempSettings);
}
function toggleRain(checkbox) {
    tempSettings.rain = checkbox.checked;
    applySettings(tempSettings);
}

// 🌟 修正：只改强调色，绝不碰底色
function changeThemeColor(color) {
    tempSettings.color = color;
    document.documentElement.style.setProperty('--accent-color', color);
    
    const r = parseInt(color.slice(1,3), 16);
    const g = parseInt(color.slice(3,5), 16);
    const b = parseInt(color.slice(5,7), 16);
    
    // 导航栏滑块颜色跟着变
    const indicator = document.getElementById('nav-indicator');
    if(indicator) indicator.style.background = `rgba(${r}, ${g}, ${b}, 0.2)`;
}

// 🌟 修正：只改透明度，底色逻辑全交给 CSS 变量管理
function changeOpacity(val) {
    tempSettings.opacity = val;
    document.documentElement.style.setProperty('--box-opacity', val);
}

function resetSettings() {
    tempSettings = { ...defaultSettings };
    applySettings(tempSettings, true);
}
function cancelSettings() {
    applySettings(currentSettings, true);
    toggleSettings(); 
}
function saveSettings() {
    currentSettings = { ...tempSettings };
    localStorage.setItem('hilovai_settings', JSON.stringify(currentSettings));
    toggleSettings();
}

window.addEventListener('DOMContentLoaded', () => {
    applySettings(currentSettings, true);
});

// ================= 3. 渲染逻辑 =================
function renderList(container, posts, isHome = false) {
    if (posts.length === 0) {
        container.innerHTML = '<div class="empty-state">这里没有内容</div>';
        return;
    }
    container.innerHTML = '';
    
    posts.forEach(post => {
        const div = document.createElement('div');
        div.className = 'list-item';
        
        div.onclick = async () => {
            if (currentTabController) currentTabController.abort();
            container.innerHTML = '<div class="empty-state">加载中...</div>';
            try {
                const folderPath = post.folder || currentTab;
                let filename = post.filename;
                if (!filename.endsWith('.md')) filename += '.md';
                const res = await fetch(`content/${folderPath}/${filename}`);
                if (!res.ok) throw new Error();
                openArticle(post.title, await res.text());
            } catch (err) {
                container.innerHTML = `<div class="empty-state">加载失败，请稍候再试。</div>`;
            }
        };
        
        let titleHTML = post.title;
        if (isHome && post.folder) {
            const tagMap = { articles: '文章', art: '画作', games: '游戏', others: '其他' };
            titleHTML = `<span class="item-tag">${tagMap[post.folder] || post.folder}</span>${post.title}`;
        }

        div.innerHTML = `
            <div class="item-title">${titleHTML}</div>
            <div class="item-date">${post.date}</div>
        `;
        container.appendChild(div);
    });
}

async function loadHome() {
    if (currentTabController) currentTabController.abort();
    currentTabController = new AbortController();
    const container = document.getElementById('list-container');
    container.innerHTML = '<div class="empty-state">正在加载...</div>';
    try {
        const res = await fetch('content/manifest.json', { signal: currentTabController.signal });
        if (!res.ok) throw new Error();
        const data = await res.json();
        
        let allPosts = [];
        for (let key in data) {
            data[key].forEach(post => { post.folder = key; allPosts.push(post); });
        }
        allPosts.sort((a, b) => new Date(b.date) - new Date(a.date));
        const latestPosts = allPosts.slice(0, 5);
        if (currentTab !== 'home') return;
        renderList(container, latestPosts, true);
    } catch (err) {
        if (err.name === 'AbortError') return;
        container.innerHTML = '<div class="empty-state">加载失败，请稍候再试。</div>';
    }
}

async function fetchArticles(folder) {
    if (currentTabController) currentTabController.abort();
    currentTabController = new AbortController();
    const container = document.getElementById('list-container');
    container.innerHTML = '<div class="empty-state">正在加载...</div>';
    try {
        const res = await fetch('content/manifest.json', { signal: currentTabController.signal });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (currentTab !== folder) return;
        renderList(container, data[folder] || []);
    } catch (err) {
        if (err.name === 'AbortError') return;
        container.innerHTML = '<div class="empty-state">加载失败，请稍候再试。</div>';
    }
}

async function loadAbout() {
    const container = document.getElementById('list-container');
    container.innerHTML = '<div class="empty-state">正在加载...</div>';
    try {
        const [introRes, logRes] = await Promise.allSettled([
            fetch('content/intro.md'), fetch('content/changelog.md')
        ]);
        let html = '';
        if (introRes.status === 'fulfilled' && introRes.value.ok) {
            html += `<div class="markdown-body" style="margin-bottom: 30px;">${marked.parse(await introRes.value.text())}</div>`;
        }
        if (logRes.status === 'fulfilled' && logRes.value.ok) {
            html += `<h3 style="border-bottom: 1px solid var(--box-border); padding-bottom: 10px; margin-bottom: 15px;">更新日志</h3>`;
            html += `<div class="markdown-body">${marked.parse(await logRes.value.text())}</div>`;
        }
        container.innerHTML = html || '<div class="empty-state">暂无内容</div>';
    } catch {
        container.innerHTML = '<div class="empty-state">加载失败，请稍候再试。</div>';
    }
}

// ================= 4. Tab 切换与阅读 =================
function switchTab(tabId, element, event) {
    if (event) event.preventDefault(); 
    currentTab = tabId;
    
    document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
    if(element) element.classList.add('active');
    moveIndicator(element); 

    sidebar.style.display = 'none';
    document.getElementById('main-content').style.flex = '1';
    document.getElementById('reading-view').style.display = 'none';
    document.getElementById('list-view').style.display = 'block';
    
    const titleMap = { home: '最近更新', articles: '文章', art: '画作', games: '小游戏', others: '其他', about: '关于' };
    document.getElementById('page-title').innerText = titleMap[tabId];

    if (tabId === 'home') loadHome();
    else if (tabId === 'about') loadAbout();
    else fetchArticles(tabId);
}

function openArticle(title, markdownText) {
    document.getElementById('list-view').style.display = 'none';
    document.getElementById('reading-view').style.display = 'block';
    sidebar.style.display = 'block'; 
    document.getElementById('main-content').style.flex = '3';

    document.getElementById('article-title').innerText = title;
    const contentDiv = document.getElementById('dynamic-content');
    
    // 图片路径纠正
    let cleanText = markdownText.replace(/(?:\.\.\/)+images\//g, 'images/').replace(/\/images\//g, 'images/');
    contentDiv.innerHTML = marked.parse(cleanText);

    const headings = contentDiv.querySelectorAll('h1, h2, h3');
    const sidebarList = document.getElementById('sidebar-list');
    sidebarList.innerHTML = '';
    
    headings.forEach((h, index) => {
        const id = `heading-${index}`;
        h.id = id;
        const li = document.createElement('li');
        li.innerText = h.innerText;
        li.style.paddingLeft = `${(parseInt(h.tagName[1]) - 1) * 10}px`; 
        li.onclick = () => h.scrollIntoView({ behavior: 'smooth' });
        sidebarList.appendChild(li);
    });
    
    if (headings.length === 0) sidebarList.innerHTML = '<li>无目录</li>';
}

function closeArticle(event) {
    if (event) event.preventDefault();
    document.getElementById('reading-view').style.display = 'none';
    document.getElementById('list-view').style.display = 'block';
    sidebar.style.display = 'none';
    document.getElementById('main-content').style.flex = '1';
    
    if (currentTab !== 'home' && currentTab !== 'about') fetchArticles(currentTab);
    else if (currentTab === 'home') loadHome();
}

function moveIndicator(element) {
    if (!element) return;
    const indicator = document.getElementById('nav-indicator');
    if (!indicator) return;
    indicator.style.left = `${element.offsetLeft}px`;
    indicator.style.width = `${element.offsetWidth}px`;
}

window.onload = () => {
    updateGreeting(); 
    const homeLink = document.querySelector('.nav-links a[data-tab="home"]');
    switchTab('home', homeLink, null);
    
    setTimeout(() => {
        moveIndicator(homeLink);
        const color = getComputedStyle(document.documentElement).getPropertyValue('--accent-color').trim();
        changeThemeColor(color);
    }, 50);

    window.addEventListener('resize', () => {
        const activeLink = document.querySelector('.nav-links a.active');
        if (activeLink) moveIndicator(activeLink);
    });
};