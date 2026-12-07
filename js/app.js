// 全局变量
window.rainEnabled = true;

// 1. 滚动控制
function scrollToMain() {
    document.getElementById('main-section').scrollIntoView({ behavior: 'smooth' });
}
function scrollToTop() {
    document.getElementById('intro-section').scrollIntoView({ behavior: 'smooth' });
}

// 2. 设置面板与主题
function toggleSettings() {
    document.getElementById('settings-panel').classList.toggle('show');
}
function toggleTheme(checkbox) {
    if (checkbox.checked) {
        document.documentElement.removeAttribute('data-theme');
    } else {
        document.documentElement.setAttribute('data-theme', 'light');
    }
}
function toggleRain(checkbox) {
    window.rainEnabled = checkbox.checked;
}

// 3. 核心：读取 Markdown 与切换
async function loadContent(tabId) {
    const titleMap = {
        home: '首页', articles: '文章', art: '画作', games: '小游戏', others: '其他'
    };
    
    // 更新标题
    document.getElementById('page-title').innerText = titleMap[tabId];
    
    // 右侧正文区域
    const contentDiv = document.getElementById('dynamic-content');
    contentDiv.innerHTML = '<p style="color:#888;">正在加载中...</p>';

    try {
        // 去 content 文件夹下找对应的 .md 文件
        const response = await fetch(`content/${tabId}.md`);
        
        if (!response.ok) throw new Error('文件不存在或网络错误');
        
        const markdownText = await response.text();
        // 用 marked.js 渲染
        contentDiv.innerHTML = marked.parse(markdownText);
    } catch (error) {
        console.error('加载失败:', error);
        // 如果文件不存在或没写内容，显示默认提示
        contentDiv.innerHTML = '<div class="empty-state">这里没有内容</div>';
    }

    // 左侧目录处理（简单的占位，后续可做自动解析标题）
    document.getElementById('sidebar-list').innerHTML = `<li>暂无目录</li>`;
    if(tabId === 'home') {
        document.getElementById('sidebar-list').innerHTML = `<li>这里是简介</li>`;
    }
}

function switchTab(tabId, element, event) {
    // 阻止 <a> 标签默认的回到顶部行为
    if (event) event.preventDefault(); 

    // 切换导航栏高亮
    document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));
    if(element) element.classList.add('active');

    // 显示或隐藏返回按钮
    const backBtn = document.getElementById('back-btn');
    if (tabId === 'home') {
        backBtn.style.display = 'none';
    } else {
        backBtn.style.display = 'block';
    }

    // 加载内容
    loadContent(tabId);
}

function goHome(event) {
    // 🌟 新增这句：同样阻止默认行为
    if (event) event.preventDefault();

    const homeLink = document.querySelector('.nav-links a[data-tab="home"]');
    switchTab('home', homeLink, null);
}

// 页面初始化
window.onload = () => {
    const homeLink = document.querySelector('.nav-links a[data-tab="home"]');
    switchTab('home', homeLink);
};