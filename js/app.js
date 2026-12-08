// ================= 配置区 =================
const GITHUB_USER = "Hilovai";      // 你的 GitHub 用户名
const GITHUB_REPO = "hilovai.github.io"; // 你的仓库名
// ==========================================

window.rainEnabled = true;
let currentTab = 'home';
let scrollY = 0;
let isAnimating = false;

// 1. 页面滚动控制（系统启动般的丝滑）
const introSection = document.getElementById('intro-section');
const mainSection = document.getElementById('main-section');

function scrollToMain() {
    if (isAnimating) return;
    isAnimating = true;
    // 起始页向上滑出，主页面滑入
    introSection.style.transform = 'translateY(-100vh)';
    mainSection.style.transform = 'translateY(0)';
    setTimeout(() => isAnimating = false, 800);
}

function scrollToTop() {
    if (isAnimating || currentTab !== 'home') return; // 只有首页能回起始页
    isAnimating = true;
    introSection.style.transform = 'translateY(0)';
    mainSection.style.transform = 'translateY(100vh)';
    setTimeout(() => isAnimating = false, 800);
}

// 监听全局鼠标滚轮
window.addEventListener('wheel', (e) => {
    if (isAnimating) return;

    // 如果在起始页，往下滑进入主页面
    if (introSection.style.transform === '' || introSection.style.transform === 'translateY(0)') {
        if (e.deltaY > 0) scrollToMain();
    } 
    // 如果在主页面
    else {
        // 如果当前是首页，且主页面滚动条在最顶端，且往上滚 -> 回起始页
        if (currentTab === 'home' && document.querySelector('.main-content').scrollTop === 0 && e.deltaY < 0) {
            scrollToTop();
        }
    }
});

// 初始状态：主页面在下方
mainSection.style.transform = 'translateY(100vh)';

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
    // 同时更新导航栏高亮的背景色（转成 rgba 形式）
    const r = parseInt(color.slice(1,3), 16);
    const g = parseInt(color.slice(3,5), 16);
    const b = parseInt(color.slice(5,7), 16);
    document.querySelectorAll('.nav-links a.active').forEach(el => {
        el.style.background = `rgba(${r}, ${g}, ${b}, 0.15)`;
    });
}

function changeOpacity(val) {
    document.documentElement.style.setProperty('--box-opacity', val);
}

// 3. 核心：自动读取 GitHub 文章列表
async function fetchArticles(folder) {
    const listContainer = document.getElementById('list-container');
    listContainer.innerHTML = '<div class="empty-state">正在从 GitHub 拉取数据...</div>';
    
    // 更新左侧目录
    document.getElementById('sidebar-list').innerHTML = '<li>加载中...</li>';

    try {
        // 调用 GitHub API 获取文件夹内容
        const res = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/contents/content/${folder}`);
        if (!res.ok) throw new Error("找不到文件夹或 API 请求超限");
        
        const files = await res.json();
        const mdFiles = files.filter(f => f.name.endsWith('.md'));

        if (mdFiles.length === 0) {
            listContainer.innerHTML = '<div class="empty-state">这里没有内容</div>';
            document.getElementById('sidebar-list').innerHTML = '<li>暂无目录</li>';
            return;
        }

        listContainer.innerHTML = ''; // 清空加载提示
        const sidebarList = document.getElementById('sidebar-list');
        sidebarList.innerHTML = '';

        for (let file of mdFiles) {
            // 获取每个 Markdown 文件的原始内容
            const rawRes = await fetch(file.download_url);
            const text = await rawRes.text();

            // 解析元数据
            const title = file.name.replace('.md', ''); // 默认用文件名做标题
            const wordCount = text.length;
            const readTime = Math.max(1, Math.ceil(wordCount / 400)); // 按照 400 字/分钟计算
            
            // 从 GitHub API 获取文件的更新时间（格式化为 YYYY-MM-DD）
            const commitDate = new Date().toISOString().split('T')[0]; // 暂时用今天代替，若要精确需查 commits API

            // 尝试提取第一张图片
            const imgMatch = text.match(/!\[.*?\]\((.*?)\)/);
            const imgSrc = imgMatch ? imgMatch[1] : null;

            // 生成卡片 HTML
            const card = document.createElement('div');
            card.className = 'post-card';
            card.onclick = () => openArticle(title, text);
            card.innerHTML = `
                <h2>${title}</h2>
                <div class="post-meta">
                    <span>📅 ${commitDate}</span>
                    <span>⏱️ ${readTime} 分钟阅读</span>
                </div>
                ${imgSrc ? `<img src="${imgSrc}" class="post-img" alt="封面">` : ''}
                <p style="color:#888; font-size:14px;">点击阅读全文...</p>
            `;
            listContainer.appendChild(card);

            // 生成左侧目录项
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
    if(element) {
        element.classList.add('active');
        // 补上动态颜色
        const color = getComputedStyle(document.documentElement).getPropertyValue('--accent-color').trim();
        const r = parseInt(color.slice(1,3), 16), g = parseInt(color.slice(3,5), 16), b = parseInt(color.slice(5,7), 16);
        element.style.background = `rgba(${r}, ${g}, ${b}, 0.15)`;
    }

    // 关闭阅读视图，显示列表视图
    document.getElementById('reading-view').style.display = 'none';
    document.getElementById('list-view').style.display = 'block';
    
    const titleMap = { home: '首页', articles: '文章', art: '画作', games: '小游戏', others: '其他' };
    document.getElementById('page-title').innerText = titleMap[tabId];

    if (tabId === 'home') {
        document.getElementById('list-container').innerHTML = '<div class="post-card"><h2>欢迎来到我的博客</h2><p>这里以后会展示最新和置顶内容。</p></div>';
        document.getElementById('sidebar-list').innerHTML = '<li>这里是简介</li>';
    } else {
        // 去 GitHub 拉取对应文件夹的内容
        fetchArticles(tabId);
    }
}

// 5. 打开文章
function openArticle(title, markdownText) {
    document.getElementById('list-view').style.display = 'none';
    document.getElementById('reading-view').style.display = 'block';
    document.getElementById('article-title').innerText = title;
    
    // 渲染 Markdown
    const contentDiv = document.getElementById('dynamic-content');
    contentDiv.innerHTML = marked.parse(markdownText);

    // 生成文章内的标题目录
    const headings = contentDiv.querySelectorAll('h1, h2, h3');
    const sidebarList = document.getElementById('sidebar-list');
    sidebarList.innerHTML = '';
    
    headings.forEach((h, index) => {
        const id = `heading-${index}`;
        h.id = id;
        const li = document.createElement('li');
        li.innerText = h.innerText;
        li.style.paddingLeft = `${(parseInt(h.tagName[1]) - 1) * 10}px`; // 根据 h1/h2 缩进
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
    // 重新加载列表目录
    if (currentTab !== 'home') fetchArticles(currentTab);
}

// 初始化
window.onload = () => {
    const homeLink = document.querySelector('.nav-links a[data-tab="home"]');
    switchTab('home', homeLink, null);
};