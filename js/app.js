const GITHUB_USER = "Hilovai";
const GITHUB_REPO = "hilovai.github.io";

window.rainEnabled = true;
let currentTab = 'home';
let isAnimating = false;
let currentTabController = null; // 用于取消上一次没请求完的任务
let isAtMain = false; 

const introSection = document.getElementById('intro-section');
const mainSection = document.getElementById('main-section');
const sidebar = document.getElementById('sidebar');

// 初始化主页面位置
mainSection.style.transform = 'translateY(100vh)';

// ================= 1. 起始页：动态问候语与视差效果 =================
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

// 背景视差效果 (只在起始页生效)
document.addEventListener('mousemove', (e) => {
    if (isAtMain) return; // 如果到了主页面，不触发
    const bg = document.querySelector('.bg-wrapper');
    const x = (window.innerWidth / 2 - e.clientX) / 60; // 除以60控制移动幅度
    const y = (window.innerHeight / 2 - e.clientY) / 60;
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
    
    // 视差复位，避免主页背景偏移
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

// 滚轮与触屏监听(代码不变，直接沿用之前的)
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

// ================= 2. 设置面板与状态管理 =================

// 默认设置
const defaultSettings = { theme: 'dark', rain: true, color: '#7a89ff', opacity: '0.75' };
// 当前生效的设置（从 localStorage 读，没有就用默认）
let currentSettings = JSON.parse(localStorage.getItem('hilovai_settings')) || { ...defaultSettings };
// 临时设置（用于取消回滚）
let tempSettings = { ...currentSettings };

// 应用设置的函数
function applySettings(settings, updateUI = false) {
    if (settings.theme === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
    } else {
        document.documentElement.removeAttribute('data-theme');
    }
    
    window.rainEnabled = settings.rain;
    if (updateUI) document.getElementById('rain-toggle').checked = settings.rain;

    // 这两个函数现在会同时管主色调、侧边栏、正文框和导航栏
    changeThemeColor(settings.color);
    changeOpacity(settings.opacity);
    
    if (updateUI) {
        document.getElementById('theme-color').value = settings.color;
        document.getElementById('opacity-slider').value = settings.opacity;
    }
}

// 打开/关闭面板
function toggleSettings() {
    const modal = document.getElementById('settings-modal');
    if (!modal.classList.contains('show')) {
        // 如果是要打开面板，先把当前生效的设置备份到临时变量
        tempSettings = { ...currentSettings };
        applySettings(tempSettings, true); // 同步 UI 控件
    }
    modal.classList.toggle('show');
}

// 面板内的交互（只改临时状态，实时预览，不保存）
function toggleTheme() {
    tempSettings.theme = tempSettings.theme === 'light' ? 'dark' : 'light';
    applySettings(tempSettings);
}

function toggleRain(checkbox) {
    tempSettings.rain = checkbox.checked;
    applySettings(tempSettings);
}

function changeThemeColor(color) {
    // 设置全局主题色
    document.documentElement.style.setProperty('--accent-color', color);
    
    // 提取 RGB 数值
    const r = parseInt(color.slice(1,3), 16);
    const g = parseInt(color.slice(3,5), 16);
    const b = parseInt(color.slice(5,7), 16);
    
    // 让导航栏背景使用这个颜色的半透明版，并跟随滑动条控制
    const opacity = getComputedStyle(document.documentElement).getPropertyValue('--box-opacity').trim() || '0.75';
    // 导航栏稍微降低一点透明度，让它看起来有层次
    const navOpacity = Math.max(0.1, opacity * 0.3); 
    
    document.documentElement.style.setProperty('--nav-bg', `rgba(${r}, ${g}, ${b}, ${navOpacity})`);
    
    // 导航栏滑块的指示器颜色
    const indicator = document.getElementById('nav-indicator');
    if(indicator) indicator.style.background = `rgba(${r}, ${g}, ${b}, 0.25)`;
}

function changeOpacity(val) {
    document.documentElement.style.setProperty('--box-opacity', val);
    
    // 当拖动透明度时，顺便把导航栏的透明度也刷新一下
    const color = getComputedStyle(document.documentElement).getPropertyValue('--accent-color').trim();
    const r = parseInt(color.slice(1,3), 16);
    const g = parseInt(color.slice(3,5), 16);
    const b = parseInt(color.slice(5,7), 16);
    const navOpacity = Math.max(0.1, val * 0.3);
    
    document.documentElement.style.setProperty('--nav-bg', `rgba(${r}, ${g}, ${b}, ${navOpacity})`);
}

// 底部按钮操作
function resetSettings() {
    tempSettings = { ...defaultSettings };
    applySettings(tempSettings, true);
}

function cancelSettings() {
    // 放弃修改，把 UI 和界面全部恢复成打开前的样子
    applySettings(currentSettings, true);
    toggleSettings(); 
}

function saveSettings() {
    // 将临时状态保存为当前生效状态
    currentSettings = { ...tempSettings };
    localStorage.setItem('hilovai_settings', JSON.stringify(currentSettings));
    toggleSettings();
}

// 初始化：页面加载时应用用户保存的设置
window.addEventListener('DOMContentLoaded', () => {
    applySettings(currentSettings, true);
});

// ================= 3. 页面渲染逻辑 =================

// 极简列表渲染工具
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
            // 点击文章时，也掐死列表的请求
            if (currentTabController) currentTabController.abort();
            
            container.innerHTML = '<div class="empty-state">加载中...</div>';
            try {
                const folderPath = post.folder || currentTab;
                let filename = post.filename;
                if (!filename.endsWith('.md')) filename += '.md';
                const fileUrl = `/content/${folderPath}/${filename}`;
                
                const res = await fetch(fileUrl);
                if (!res.ok) throw new Error(`HTTP 错误! 状态码: ${res.status}`);
                
                const mdText = await res.text();
                openArticle(post.title, mdText);
            } catch (err) {
                console.error("❌ 加载文章失败:", err);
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

// 读取首页
async function loadHome() {
    // 掐死上一个还没完成的请求
    if (currentTabController) currentTabController.abort();
    currentTabController = new AbortController();
    const signal = currentTabController.signal;

    const container = document.getElementById('list-container');
    container.innerHTML = '<div class="empty-state">正在加载...</div>';
    
    try {
        const res = await fetch('/content/manifest.json', { signal });
        if (!res.ok) throw new Error();
        const data = await res.json();
        
        let allPosts = [];
        for (let key in data) {
            data[key].forEach(post => { post.folder = key; allPosts.push(post); });
        }
        allPosts.sort((a, b) => new Date(b.date) - new Date(a.date));
        const latestPosts = allPosts.slice(0, 5);
        
        // 再确认一下：如果用户已经切走了，就不渲染了
        if (currentTab !== 'home') return;
        
        renderList(container, latestPosts, true);
    } catch (err) {
        if (err.name === 'AbortError') return; // 如果是被主动掐死的，直接忽略
        container.innerHTML = '<div class="empty-state">加载失败，请稍候再试。</div>';
    }
}

// 读取具体分区
async function fetchArticles(folder) {
    // 掐死上一个请求
    if (currentTabController) currentTabController.abort();
    currentTabController = new AbortController();
    const signal = currentTabController.signal;

    const container = document.getElementById('list-container');
    container.innerHTML = '<div class="empty-state">正在加载...</div>';
    
    try {
        const res = await fetch('/content/manifest.json', { signal });
        if (!res.ok) throw new Error();
        const data = await res.json();
        
        // 如果用户已经切到别的 Tab 了，直接放弃渲染
        if (currentTab !== folder) return;
        
        renderList(container, data[folder] || []);
    } catch (err) {
        if (err.name === 'AbortError') return;
        container.innerHTML = '<div class="empty-state">加载失败，请稍候再试。</div>';
    }
}

// 加载关于页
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

// ================= 4. Tab 切换与阅读界面 =================
function switchTab(tabId, element, event) {
    if (event) event.preventDefault(); 
    currentTab = tabId;
    
    document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
    if(element) element.classList.add('active');
    moveIndicator(element); 

    // 列表页隐藏侧边栏和返回按钮
    sidebar.style.display = 'none';
    document.getElementById('main-content').style.flex = '1'; // 占满
    document.getElementById('reading-view').style.display = 'none';
    document.getElementById('list-view').style.display = 'block';
    
    const titleMap = { home: '最近更新', articles: '文章', art: '画作', games: '小游戏', others: '其他', about: '关于' };
    document.getElementById('page-title').innerText = titleMap[tabId];

    if (tabId === 'home') loadHome();
    else if (tabId === 'about') loadAbout();
    else fetchArticles(tabId);
}

function openArticle(title, markdownText) {
    // 打开文章时：隐藏列表，显示阅读和侧边栏
    document.getElementById('list-view').style.display = 'none';
    document.getElementById('reading-view').style.display = 'block';
    sidebar.style.display = 'block'; 
    document.getElementById('main-content').style.flex = '3'; // 缩小正文

    document.getElementById('article-title').innerText = title;
    const contentDiv = document.getElementById('dynamic-content');
    contentDiv.innerHTML = marked.parse(markdownText);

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
    // 返回列表时，隐藏侧边栏
    sidebar.style.display = 'none';
    document.getElementById('main-content').style.flex = '1';
    
    if (currentTab !== 'home' && currentTab !== 'about') fetchArticles(currentTab);
    else if (currentTab === 'home') loadHome();
}

// 计算滑动块
function moveIndicator(element) {
    if (!element) return;
    const indicator = document.getElementById('nav-indicator');
    if (!indicator) return;
    indicator.style.left = `${element.offsetLeft}px`;
    indicator.style.width = `${element.offsetWidth}px`;
}

// 初始化
window.onload = () => {
    updateGreeting(); // 初始化问候语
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