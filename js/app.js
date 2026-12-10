// ================= 配置区 =================
const GITHUB_USER = "Hilovai";      // 你的 GitHub 用户名
const GITHUB_REPO = "hilovai.github.io"; // 你的仓库名
// ==========================================

window.rainEnabled = true;
let currentTab = 'home';
let isAnimating = false;
let isAtMain = false; 

const introSection = document.getElementById('intro-section');
const mainSection = document.getElementById('main-section');

// 初始化主页面位置（藏到底部）
mainSection.style.transform = 'translateY(100vh)';

// 往下滑进入
function scrollToMain() {
    if (isAtMain || isAnimating) return;
    isAnimating = true;
    isAtMain = true;
    
    introSection.style.transition = 'transform 0.8s cubic-bezier(0.25, 1, 0.5, 1)';
    mainSection.style.transition = 'transform 0.8s cubic-bezier(0.25, 1, 0.5, 1)';
    
    introSection.style.transform = 'translateY(-100%)';
    mainSection.style.transform = 'translateY(0)';
    
    setTimeout(() => isAnimating = false, 800);
}

// 往上滑回起始页
function scrollToTop() {
    if (!isAtMain || isAnimating) return;
    isAnimating = true;
    isAtMain = false;
    
    introSection.style.transition = 'transform 0.8s cubic-bezier(0.25, 1, 0.5, 1)';
    mainSection.style.transition = 'transform 0.8s cubic-bezier(0.25, 1, 0.5, 1)';
    
    introSection.style.transform = 'translateY(0)';
    mainSection.style.transform = 'translateY(100%)';
    
    setTimeout(() => isAnimating = false, 800);
}

// 监听全局鼠标滚轮
window.addEventListener('wheel', (e) => {
    if (isAnimating) {
        e.preventDefault(); 
        return;
    }

    if (!isAtMain) {
        if (e.deltaY > 0) {
            e.preventDefault();
            scrollToMain();
        }
    } else {
        const isListView = document.getElementById('list-view').style.display !== 'none';
        if (currentTab === 'home' && isListView) {
            const mc = document.querySelector('.main-content');
            if (mc.scrollTop <= 0 && e.deltaY < 0) {
                e.preventDefault();
                scrollToTop();
            }
        }
    }
}, { passive: false });

// 2. 设置面板与主题控制
function toggleSettings() {
    document.getElementById('settings-modal').classList.toggle('show');
}

function toggleTheme() {
    const html = document.documentElement;
    if (html.getAttribute('data-theme') === 'light') {
        html.removeAttribute('data-theme');
    } else {
        html.setAttribute('data-theme', 'light');
    }
}

function toggleRain(checkbox) {
    window.rainEnabled = checkbox.checked;
}

function changeThemeColor(color) {
    // 改变全局主题色变量
    document.documentElement.style.setProperty('--accent-color', color);
    
    // 改变导航栏滑动块的颜色
    const r = parseInt(color.slice(1,3), 16);
    const g = parseInt(color.slice(3,5), 16);
    const b = parseInt(color.slice(5,7), 16);
    const indicator = document.getElementById('nav-indicator');
    if(indicator) indicator.style.background = `rgba(${r}, ${g}, ${b}, 0.15)`;
}

function changeOpacity(val) {
    document.documentElement.style.setProperty('--box-opacity', val);
}

// 3. 核心：自动读取 GitHub 文章列表
async function fetchArticles(folder) {
    const listContainer = document.getElementById('list-container');
    listContainer.innerHTML = '<div class="empty-state">正在加载目录...</div>';
    document.getElementById('sidebar-list').innerHTML = '<li>加载中...</li>';

    try {
        // 1. 读取自动生成的清单文件 (纯本地，秒开)
        const res = await fetch('./content/manifest.json');
        if (!res.ok) throw new Error('找不到 manifest.json，请运行 python generate_manifest.py');
        
        const data = await res.json();
        const posts = data[folder] || []; // 获取对应分类的文章列表

        if (posts.length === 0) {
            listContainer.innerHTML = '<div class="empty-state">这里没有内容</div>';
            document.getElementById('sidebar-list').innerHTML = '<li>暂无目录</li>';
            return;
        }

        listContainer.innerHTML = ''; 
        const sidebarList = document.getElementById('sidebar-list');
        sidebarList.innerHTML = '';

        // 2. 遍历清单生成卡片
        for (let post of posts) {
            const card = document.createElement('div');
            card.className = 'post-card';
            
            // 点击时，动态去读取对应的 .md 文件
            card.onclick = async () => {
                listContainer.innerHTML = '<div class="empty-state">加载文章中...</div>';
                const mdRes = await fetch(`./content/${folder}/${post.filename}`);
                const mdText = await mdRes.text();
                openArticle(post.title, mdText);
            };

            card.innerHTML = `
                <h2>${post.title}</h2>
                <div class="post-meta">
                    <span>📅 ${post.date}</span>
                    <span>⏱️ ${post.readTime} 分钟阅读</span>
                </div>
                ${post.imgSrc ? `<img src="${post.imgSrc}" class="post-img" alt="封面">` : ''}
                <p style="color:#888; font-size:14px;">点击阅读全文...</p>
            `;
            listContainer.appendChild(card);

            const li = document.createElement('li');
            li.innerText = post.title;
            li.onclick = card.onclick;
            sidebarList.appendChild(li);
        }

    } catch (error) {
        console.error(error);
        listContainer.innerHTML = '<div class="empty-state">读取失败，请检查 manifest.json 是否存在。</div>';
    }
}

// 4. 切换 Tab
function switchTab(tabId, element, event) {
    if (event) event.preventDefault(); 
    currentTab = tabId;
    
    document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
    if(element) element.classList.add('active');

    moveIndicator(element); // 🌟 修复：去掉了后面的乱码

    document.getElementById('reading-view').style.display = 'none';
    document.getElementById('list-view').style.display = 'block';
    
    const titleMap = { home: '首页', articles: '文章', art: '画作', games: '小游戏', others: '其他' };
    document.getElementById('page-title').innerText = titleMap[tabId];

    if (tabId === 'home') {
        document.getElementById('sidebar-list').innerHTML = '<li>更新日志</li><li>简介</li>';
        loadHome(); 
    } else {
        fetchArticles(tabId);
    }
}

function renderHome(logHTML, introHTML) {
    const listContainer = document.getElementById('list-container');
    listContainer.innerHTML = `
        <div class="post-card" style="border-left: 4px solid var(--accent-color);">
            <h2>站点更新日志</h2>
            ${logHTML}
        </div>
        <div class="post-card" style="border-left: 4px solid var(--text-color);">
            <h2>简介</h2>
            ${introHTML}
        </div>
    `;
}

// ================= 2. 极速本地加载 + 缓存 =================
async function loadHome() {
    const listContainer = document.getElementById('list-container');
    
    // 读取本地缓存
    let cachedLog = localStorage.getItem('hilovai_log');
    let cachedIntro = localStorage.getItem('hilovai_intro');

    // 如果有缓存，秒开
    if (cachedLog && cachedIntro) {
        renderHome(cachedLog, cachedIntro);
    } else {
        listContainer.innerHTML = `<div class="empty-state">正在加载...</div>`;
    }

    try {
        const [logResponse, introResponse] = await Promise.allSettled([
            fetch('./content/changelog.md'),
            fetch('./content/intro.md')
        ]);

        let logHTML = cachedLog || '<p style="color:#888;">暂无更新日志</p>';
        let introHTML = cachedIntro || '<p style="color:#888;">暂无简介</p>';

        // 处理更新日志
        if (logResponse.status === 'fulfilled' && logResponse.value.ok) {
            const logText = await logResponse.value.text();
            logHTML = `<div class="markdown-body" style="margin-top: 15px; font-size: 14px; max-height: 250px; overflow-y: auto; padding-right: 10px;">${marked.parse(logText)}</div>`;
            localStorage.setItem('hilovai_log', logHTML); // 更新缓存
        }

        // 处理简介
        if (introResponse.status === 'fulfilled' && introResponse.value.ok) {
            const introText = await introResponse.value.text();
            introHTML = `<div class="markdown-body" style="margin-top: 15px; font-size: 15px;">${marked.parse(introText)}</div>`;
            localStorage.setItem('hilovai_intro', introHTML); // 更新缓存
        }

        // 重新渲染最新内容
        renderHome(logHTML, introHTML);

    } catch (error) {
        console.error('读取失败', error);
        if (!cachedLog && !cachedIntro) {
            listContainer.innerHTML = `<div class="empty-state">网络不佳，请稍后再试。</div>`;
        }
    }
}

// 辅助渲染函数
function renderHome(logHTML, introHTML) {
    const listContainer = document.getElementById('list-container');
    listContainer.innerHTML = `
        <div class="post-card" style="border-left: 4px solid var(--accent-color);">
            <h2>站点更新日志</h2>
            ${logHTML}
        </div>
        <div class="post-card" style="border-left: 4px solid var(--text-color);">
            <h2>简介</h2>
            ${introHTML}
        </div>
    `;
}

// 计算并移动滑动块
function moveIndicator(element) {
    if (!element) return;
    const indicator = document.getElementById('nav-indicator');
    if (!indicator) return;
    
    const left = element.offsetLeft;
    const width = element.offsetWidth;
    
    indicator.style.left = `${left}px`;
    indicator.style.width = `${width}px`;
}

// 5. 打开文章
function openArticle(title, markdownText) {
    document.getElementById('list-view').style.display = 'none';
    document.getElementById('reading-view').style.display = 'block';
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
        li.onclick = () => {
            h.scrollIntoView({ behavior: 'smooth' });
        };
        sidebarList.appendChild(li);
    });
    
    if (headings.length === 0) sidebarList.innerHTML = '<li>无目录</li>';
}

// 6. 关闭文章返回列表
function closeArticle(event) {
    if (event) event.preventDefault();
    document.getElementById('reading-view').style.display = 'none';
    document.getElementById('list-view').style.display = 'block';
    if (currentTab !== 'home') fetchArticles(currentTab);
}

// 初始化
window.onload = () => {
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