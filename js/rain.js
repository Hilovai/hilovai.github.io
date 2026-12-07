// 降雨特效脚本
const bgCanvas = document.getElementById('bg-canvas');
const fgCanvas = document.getElementById('fg-canvas');
const bgCtx = bgCanvas.getContext('2d');
const fgCtx = fgCanvas.getContext('2d');

let width, height;

function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    bgCanvas.width = width; bgCanvas.height = height;
    fgCanvas.width = width; fgCanvas.height = height;
}
window.addEventListener('resize', resize);
resize();

class Raindrop {
    constructor(isForeground) {
        this.isForeground = isForeground;
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        
        if (isForeground) {
            this.length = Math.random() * 150 + 120; 
            this.speed = Math.random() * 50 + 60; 
            this.lineWidth = Math.random() * 0.6 + 0.3; 
            this.opacity = Math.random() * 0.5 + 0.5; 
        } else {
            this.length = Math.random() * 50 + 20;
            this.speed = Math.random() * 15 + 15; 
            this.lineWidth = Math.random() * 0.8 + 0.5; 
            this.opacity = Math.random() * 0.2 + 0.1; 
        }
        this.color = `rgba(255, 255, 255, ${this.opacity})`;
    }
    fall() {
        this.y += this.speed;
        this.x -= this.speed * 0.25; 
        if (this.y - this.length > height || this.x < -100) {
            this.y = -this.length;
            this.x = Math.random() * (width + 200); 
        }
    }
    draw(ctx) {
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x - this.length * 0.25, this.y + this.length);
        ctx.strokeStyle = this.color;
        ctx.lineWidth = this.lineWidth; 
        ctx.stroke();
    }
}

const bgDrops = [];
const fgDrops = [];
for (let i = 0; i < 600; i++) bgDrops.push(new Raindrop(false));
for (let i = 0; i < 100; i++) fgDrops.push(new Raindrop(true));

let lastTime = 0;
const fps = 24; 
const interval = 1000 / fps;

function animate(currentTime) {
    requestAnimationFrame(animate);

    const deltaTime = currentTime - lastTime;
    if (deltaTime < interval) return;
    lastTime = currentTime - (deltaTime % interval);

    // 如果关闭了雨，清空画布并返回
    if (window.rainEnabled === false) {
        bgCtx.clearRect(0, 0, width, height);
        fgCtx.clearRect(0, 0, width, height);
        return; 
    }

    bgCtx.clearRect(0, 0, width, height);
    fgCtx.clearRect(0, 0, width, height);

    bgDrops.forEach(drop => { drop.fall(); drop.draw(bgCtx); });
    fgDrops.forEach(drop => { drop.fall(); drop.draw(fgCtx); });
}
requestAnimationFrame(animate);