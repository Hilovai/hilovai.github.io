// ================= 配置区 =================
const GITHUB_USER = "Hilovai";      // 你的 GitHub 用户名
const GITHUB_REPO = "hilovai.github.io"; // 你的仓库名
// ==========================================

window.rainEnabled = true;
let currentTab = 'home';
let isAnimating = false;
let isAtMain = false; // 🌟 新增：记录当前是否在主页面

const introSection = document.getElementById('intro-section');
const mainSection = document.getElementById('main-section');

// 初始化主页面位置
mainSection.style.transform = 'translateY(100vh)';

// 往下滑进入
function scrollToMain() {
    if (isAtMain || isAnimating) return;
    isAnimating = true;
    isAtMain = true;
    
    // 采用 iOS 级别的丝滑减速曲线 (ease-out)
    introSection.style.transition = 'transform 0.8s cubic-bezier(0.25, 1, 0.5, 1)';
    mainSection.style.transition = 'transform 0.8s cubic-bezier(0.25, 1, 0.5, 1)';
    
    // 起始页像电梯一样升走，主页从底下顶上来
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
    
    // 起始页重新降下来，主页落回底部
    introSection.style.transform = 'translateY(0)';
    mainSection.style.transform = 'translateY(100%)';
    
    setTimeout(() => isAnimating = false, 800);
}

// 监听全局鼠标滚轮
window.addEventListener('wheel', (e) => {
    // 如果正在动画中，强行拦截滚动，防止中断导致 Bug
    if (isAnimating) {
        e.preventDefault(); 
        return;
    }

    if (!isAtMain) {
        // 当前在起始页，只要往下滚，就进入主页面
        if (e.deltaY > 0) {
            e.preventDefault();
            scrollToMain();
        }
    } else {
        // 当前在主页面
        // 判断条件：必须是“首页” Tab，且没有点进文章（即列表视图可见），且内容区滚到了最顶端，且是往上滚
        const isListView = document.getElementById('list-view').style.display !== 'none';
        
        if (currentTab === 'home' && isListView) {
            const mc = document.querySelector('.main-content');
            if (mc.scrollTop <= 0 && e.deltaY < 0) {
                e.preventDefault();
                scrollToTop();
            }
        }
    }
}, { passive: false }); // 必须加 passive: false 才能用 preventDefault 阻止原生滚动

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
    const r = parseInt(color.slice(1,3), 16);
    const g = parseInt(color.slice(3,5), 16);
    const b = parseInt(color.slice(5,7), 16);
    
    // 修改滑动块的颜色
    document.getElementById('nav-indicator').style.background = `rgba(${r}, ${g}, ${b}, 0.15)`;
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
            let text = await rawRes.text();

            // ================= 优化：从文件名提取日期 =================
            // 假设你的文件名格式是: 2026-12-08-文章名.md
            let title = file.name.replace('.md', ''); 
            let date = new Date().toISOString().split('T')[0]; // 默认今天

            // 正则匹配文件名开头的 YYYY-MM-DD
            const fileNameDateMatch = file.name.match(/^(\d{4}-\d{2}-\d{2})-(.*)\.md$/);
            if (fileNameDateMatch) {
                date = fileNameDateMatch[1];
                title = fileNameDateMatch[2]; // 提取横线后面的部分作为标题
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
            // ======================================================

            // 计算阅读时间
            const wordCount = text.length;
            const readTime = Math.max(1, Math.ceil(wordCount / 400)); 

            // 尝试提取第一张图片作为封面
            const imgMatch = text.match(/!\[.*?\]\((.*?)\)/);
            let imgSrc = imgMatch ? imgMatch[1] : null;
            
            // 因为 Markdown 在 content/articles 里，图片在 images 里
            // 如果你写的是 ../../images/xxx.webp，网页上其实是不用加 ../../ 的
            if (imgSrc && imgSrc.startsWith('../../')) {
                imgSrc = imgSrc.replace('../../', '');
            }

            // 生成卡片 HTML
            const card = document.createElement('div');
            card.className = 'post-card';
            card.onclick = () => openArticle(title, text);
            card.innerHTML = `
                <h2>${title}</h2>
                <div class="post-meta">
                    <span>📅 ${date}</span>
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
    
    // 切换激活状态
    document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
    if(element) element.classList.add('active');

    // 移动滑动块
    moveIndicator(element);

    // 关闭阅读视图，显示列表视图
    document.getElementById('reading-view').style.display = 'none';
    document.getElementById('list-view').style.display = 'block';
    
    const titleMap = { home: '首页', articles: '文章', art: '画作', games: '小游戏', others: '其他' };
    document.getElementById('page-title').innerText = titleMap[tabId];

            if (tabId === 'home') {
        document.getElementById('sidebar-list').innerHTML = '<li>📢 更新日志</li><li>👋 简介</li>';
        loadChangelog(); // 动态加载日志
    } else {
        fetchArticles(tabId);
    }
}

//  新增：专门加载更新日志的函数
async function loadChangelog() {
    const listContainer = document.getElementById('list-container');
    
    // 先显示一个加载中的骨架，防止闪屏
    listContainer.innerHTML = `
        <div class="post-card">
            <h2>站点更新日志</h2>
            <div class="post-meta"><span>正在拉取日志...</span></div>
        </div>
        <div class="post-card">
            <h2>欢迎来到我的博客</h2>
            <p style="color: #ccc; line-height: 1.6; margin-top: 10px;">这里是Hilovai的个人自留地，记录代码、画作和生活。</p>
        </div>
    `;

    try {
        // 直接请求 content/changelog.md
        const res = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${GITHUB_REPO}/contents/content/changelog.md`);
        if (!res.ok) throw new Error('没有更新日志文件');
        
        const fileData = await res.json();
        const rawRes = await fetch(fileData.download_url);
        const text = await rawRes.text();

        // 将渲染好的 HTML 塞进去
        listContainer.innerHTML = `
            <div class="post-card" style="border-left: 4px solid var(--accent-color);">
                <h2>站点更新日志</h2>
                <div class="markdown-body" style="margin-top: 15px; font-size: 14px; max-height: 300px; overflow-y: auto; padding-right: 10px;">
                    ${marked.parse(text)}
                </div>
            </div>
            <div class="post-card">
                <h2>欢迎来到我的博客</h2>
                <p style="color: #ccc; line-height: 1.6; margin-top: 10px;">这里是Hilovai的个人自留地，记录代码、画作和生活。</p>
            </div>
        `;
    } catch (error) {
        console.error(error);
        // 如果出错或没写文件，就只展示欢迎语
        listContainer.innerHTML = `
            <div class="post-card" style="border-left: 4px solid var(--accent-color);">
                <h2>站点更新日志</h2>
                <p style="color:#888; margin-top:10px;">暂无更新日志，请在 content/changelog.md 中添加。</p>
            </div>
            <div class="post-card">
                <h2>欢迎来到我的博客</h2>
                <p style="color: #ccc; line-height: 1.6; margin-top: 10px;">这里是Hilovai的个人自留地，记录代码、画作和生活。</p>
            </div>
        `;
    }
}
}

//  计算并移动滑动块的函数
function moveIndicator(element) {
    if (!element) return;
    const indicator = document.getElementById('nav-indicator');
    const navContainer = document.getElementById('nav-links');
    
    // 获取被点击元素的相对位置和宽度
    const left = element.offsetLeft;
    const width = element.offsetWidth;
    
    // 应用位置和宽度
    indicator.style.left = `${left}px`;
    indicator.style.width = `${width}px`;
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
    
    //  初始化滑动块位置（页面刚加载时）
    setTimeout(() => {
        moveIndicator(homeLink);
        // 顺便把颜色初始化
        const color = getComputedStyle(document.documentElement).getPropertyValue('--accent-color').trim();
        changeThemeColor(color);
    }, 50);

    //  监听窗口缩放，防止缩放后位置错乱
    window.addEventListener('resize', () => {
        const activeLink = document.querySelector('.nav-links a.active');
        if (activeLink) moveIndicator(activeLink);
    });
};