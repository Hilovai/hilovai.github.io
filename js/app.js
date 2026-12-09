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
    document.documentElement.style.setProperty('--accent-color', color);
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
    listContainer.innerHTML = '<div class="empty-state">正在从 GitHub 拉取数据...</div>';
    
    document.getElementById('sidebar-list').innerHTML = '<li>加载中...</li>';

    try {
        const res = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/contents/content/${folder}`);
        if (!res.ok) throw new Error("找不到文件夹或 API 请求超限");
        
        const files = await res.json();
        const mdFiles = files.filter(f => f.name.endsWith('.md'));

        if (mdFiles.length === 0) {
            listContainer.innerHTML = '<div class="empty-state">这里没有内容</div>';
            document.getElementById('sidebar-list').innerHTML = '<li>暂无目录</li>';
            return;
        }

        listContainer.innerHTML = ''; 
        const sidebarList = document.getElementById('sidebar-list');
        sidebarList.innerHTML = '';

        for (let file of mdFiles) {
            const rawRes = await fetch(file.download_url);
            let text = await rawRes.text();

            let title = file.name.replace('.md', ''); 
            let date = new Date().toISOString().split('T')[0];

            const fileNameDateMatch = file.name.match(/^(\d{4}-\d{2}-\d{2})-(.*)\.md$/);
            if (fileNameDateMatch) {
                date = fileNameDateMatch[1];
                title = fileNameDateMatch[2];
            }
            
            const frontMatterRegex = /^---\n([\s\S]*?)\n---\n/;
            const match = text.match(frontMatterRegex);
            if (match) {
                text = text.replace(frontMatterRegex, '');
                const yaml = match[1];
                const titleMatch = yaml.match(/title:\s*(.*)/);
                const dateMatch = yaml.match(/date:\s*(.*)/);
                if (titleMatch) title = titleMatch[1].trim();
                if (dateMatch) date = dateMatch[1].trim();
            }

            const wordCount = text.length;
            const readTime = Math.max(1, Math.ceil(wordCount / 400)); 

            const imgMatch = text.match(/!\[.*?\]\((.*?)\)/);
            let imgSrc = imgMatch ? imgMatch[1] : null;
            
            if (imgSrc && imgSrc.startsWith('../../')) {
                imgSrc = imgSrc.replace('../../', '');
            }

            const card = document.createElement('div');
            card.className = 'post-card';
            card.onclick = () => openArticle(title, text);
            card.innerHTML = `
                <h2>${title}</h2>
                <div class="post-meta">
                    <span>${date}</span>
                    <span>⏱ ${readTime} 分钟阅读</span>
                </div>
                ${imgSrc ? `<img src="${imgSrc}" class="post-img" alt="封面">` : ''}
                <p style="color:#888; font-size:14px;">点击阅读全文...</p>
            `;
            listContainer.appendChild(card);

            const li = document.createElement('li');
            li.innerText = title;
            li.onclick = () => openArticle(title, text);
            sidebarList.appendChild(li);
        }

    } catch (error) {
        console.error(error);
        listContainer.innerHTML = '<div class="empty-state">拉取失败，请检查配置或网络。</div>';
        document.getElementById('sidebar-list').innerHTML = '<li>获取失败</li>';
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

// 新增：专门加载更新日志的函数
// 新增：专门加载更新日志和简介的函数（带缓存和加速）
async function loadHome() {
    const listContainer = document.getElementById('list-container');
    
    // 1. 先看看浏览器本地有没有缓存
    let cachedLog = localStorage.getItem('hilovai_log');
    let cachedIntro = localStorage.getItem('hilovai_intro');

    // 如果有缓存，直接瞬间渲染，一毫秒都不用等！
    if (cachedLog && cachedIntro) {
        renderHome(cachedLog, cachedIntro);
    } else {
        // 如果没缓存（第一次访问），显示加载中
        listContainer.innerHTML = `
            <div class="post-card">
                <h2>站点更新日志</h2>
                <div class="post-meta"><span>正在拉取日志...</span></div>
            </div>
            <div class="post-card">
                <h2>简介</h2>
                <p style="color: #ccc; margin-top: 10px;">正在拉取简介...</p>
            </div>
        `;
    }

    // 2. 去后台拉取最新的内容（使用国内更稳定的 jsDelivr CDN 加速）
    // 注意：把 main 换成你的默认分支名，通常是 main 或 master
    const branch = 'main'; 
    const cdnBase = `https://cdn.jsdelivr.net/gh/${GITHUB_USER}/${GITHUB_REPO}@${branch}/content/`;
    
    try {
        // 用 allSettled 代替 all，这样即使日志挂了，简介也能正常显示
        const [logResponse, introResponse] = await Promise.allSettled([
            fetch(`${cdnBase}changelog.md?t=${Date.now()}`), // 加时间戳防止 CDN 缓存不更新
            fetch(`${cdnBase}intro.md?t=${Date.now()}`)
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

        // 只有在成功拿到新数据时才重新渲染，避免闪烁
        if (logResponse.status === 'fulfilled' || introResponse.status === 'fulfilled') {
            renderHome(logHTML, introHTML);
        }

    } catch (error) {
        console.error('拉取失败，使用缓存或默认显示', error);
        // 如果彻底断网了，且本地连缓存都没有，显示兜底提示
        if (!cachedLog && !cachedIntro) {
            listContainer.innerHTML = `
                <div class="post-card" style="border-left: 4px solid var(--accent-color);">
                    <h2>简介</h2>
                    <p style="color: #ccc; margin-top: 10px;">网络似乎不太好，加载失败啦，请稍后刷新试试。</p>
                </div>
            `;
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