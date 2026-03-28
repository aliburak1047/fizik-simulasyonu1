const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

let animId;
let dynamicScale = 12; 
let trajectoryData = [];
let currentBall = { cx: 80, cy: 0, active: false }; // Topun güncel konumu
let isSimulating = false;

function setupCanvas() {
    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;
    updateScale();
    drawAll();
}

window.addEventListener('resize', setupCanvas);

// UI Değişiklikleri
const controls = ['v0', 'angle', 'height'];
controls.forEach(id => {
    document.getElementById(id).oninput = function() {
        document.getElementById(id[0] + 'Disp').innerText = this.value;
        if(!isSimulating) drawAll();
    };
});

document.getElementById('gravitySelect').onchange = function() {
    document.getElementById('gDisp').innerText = this.options[this.selectedIndex].text.split(' ')[0];
    updateScale();
    if(!isSimulating) drawAll();
};

function updateScale() {
    const g = parseFloat(document.getElementById('gravitySelect').value);
    if (g < 4) dynamicScale = 6;       
    else if (g > 20) dynamicScale = 18; 
    else dynamicScale = 12;
}

// Ana Çizim Fonksiyonu (Her şeyi birleştirir)
function drawAll(hoverPoint = null) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const groundY = canvas.height - 80;
    
    // 1. Zemin
    ctx.strokeStyle = "#475569";
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(canvas.width, groundY); ctx.stroke();
    ctx.setLineDash([]);

    // 2. Yörünge ve Noktalar
    if(document.getElementById('showPath').checked && trajectoryData.length > 0) {
        ctx.beginPath(); 
        ctx.strokeStyle = "rgba(56, 189, 248, 0.3)";
        ctx.lineWidth = 2;
        trajectoryData.forEach((p, i) => i === 0 ? ctx.moveTo(p.cx, p.cy) : ctx.lineTo(p.cx, p.cy));
        ctx.stroke();

        trajectoryData.forEach(p => {
            ctx.fillStyle = (hoverPoint && p === hoverPoint) ? "#fbbf24" : "#38bdf8";
            ctx.beginPath(); 
            ctx.arc(p.cx, p.cy, (hoverPoint && p === hoverPoint) ? 6 : 3, 0, Math.PI*2); 
            ctx.fill();
        });
    }

    // 3. Top (Cisim)
    if (!isSimulating) {
        // Simülasyon yoksa başlangıç yüksekliğine göre çiz
        const h0 = parseFloat(document.getElementById('height').value);
        currentBall.cx = 80;
        currentBall.cy = groundY - (h0 * dynamicScale);
    }
    
    ctx.fillStyle = "#ffffff";
    ctx.shadowBlur = 15; ctx.shadowColor = "#38bdf8";
    ctx.beginPath(); ctx.arc(currentBall.cx, currentBall.cy, 10, 0, Math.PI*2); ctx.fill();
    ctx.shadowBlur = 0;
}

function startSimulation() {
    cancelAnimationFrame(animId);
    trajectoryData = [];
    isSimulating = true;
    
    const mode = document.getElementById('mode').value;
    const g = parseFloat(document.getElementById('gravitySelect').value);
    const h0 = parseFloat(document.getElementById('height').value);
    let v0 = parseFloat(document.getElementById('v0').value);
    let angleDeg = parseFloat(document.getElementById('angle').value);

    if (mode === "yatay") angleDeg = 0;
    else if (mode === "yukari_dusey") angleDeg = 90;
    else if (mode === "asagi_dusey") angleDeg = 270;
    else if (mode === "serbest") { v0 = 0; angleDeg = 0; }

    const angleRad = (angleDeg * Math.PI) / 180;
    let t = 0;
    const dt = 0.02;
    let lastPointT = 0;

    function frame() {
        let x = v0 * Math.cos(angleRad) * t;
        let y = h0 + (v0 * Math.sin(angleRad) * t) - (0.5 * g * t * t);
        let vx = v0 * Math.cos(angleRad);
        let vy = (v0 * Math.sin(angleRad)) - (g * t);

        currentBall.cx = 80 + (x * dynamicScale);
        currentBall.cy = (canvas.height - 80) - (y * dynamicScale);

        if (currentBall.cy <= canvas.height - 80 && currentBall.cx > 0) {
            if (t - lastPointT > 0.2) {
                trajectoryData.push({ cx: currentBall.cx, cy: currentBall.cy, t, x, y, vx, vy });
                lastPointT = t;
            }

            drawAll();

            if(document.getElementById('showVectors').checked) {
                drawArrow(currentBall.cx, currentBall.cy, currentBall.cx + vx*2, currentBall.cy - vy*2, "#10b981");
                drawArrow(currentBall.cx, currentBall.cy, currentBall.cx, currentBall.cy + 40, "#fbbf24");
            }

            document.getElementById('tOut').innerText = t.toFixed(2);
            document.getElementById('xOut').innerText = Math.abs(x).toFixed(2);
            document.getElementById('yOut').innerText = Math.max(0, y).toFixed(2);

            t += dt;
            animId = requestAnimationFrame(frame);
        } else {
            isSimulating = false;
            cancelAnimationFrame(animId);
            drawAll(); // Son konumu sabitle
        }
    }
    frame();
}

canvas.addEventListener('mousemove', (e) => {
    if (isSimulating) return; // Simülasyon sırasında tooltip kapalı
    
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    let hover = null;
    trajectoryData.forEach(p => {
        const d = Math.sqrt((mx - p.cx)**2 + (my - p.cy)**2);
        if (d < 10) hover = p;
    });

    drawAll(hover);

    if (hover) {
        canvas.style.cursor = 'crosshair';
        ctx.fillStyle = "rgba(15, 23, 42, 0.95)";
        ctx.strokeStyle = "#38bdf8";
        ctx.fillRect(mx + 15, my - 85, 150, 90);
        ctx.strokeRect(mx + 15, my - 85, 150, 90);
        ctx.fillStyle = "white";
        ctx.font = "bold 12px Inter";
        ctx.fillText(`T: ${hover.t.toFixed(2)}s`, mx + 25, my - 65);
        ctx.fillText(`X: ${hover.x.toFixed(2)}m`, mx + 25, my - 48);
        ctx.fillText(`Y: ${hover.y.toFixed(2)}m`, mx + 25, my - 31);
        ctx.fillText(`Vy: ${hover.vy.toFixed(2)}m/s`, mx + 25, my - 14);
    } else {
        canvas.style.cursor = 'default';
    }
});

function drawArrow(fx, fy, tx, ty, color) {
    const head = 10;
    const angle = Math.atan2(ty - fy, tx - fx);
    ctx.strokeStyle = color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(tx, ty);
    ctx.lineTo(tx - head * Math.cos(angle - Math.PI/6), ty - head * Math.sin(angle - Math.PI/6));
    ctx.moveTo(tx, ty);
    ctx.lineTo(tx - head * Math.cos(angle + Math.PI/6), ty - head * Math.sin(angle + Math.PI/6));
    ctx.stroke();
}

document.getElementById('fireBtn').onclick = startSimulation;
document.getElementById('resetBtn').onclick = () => { 
    cancelAnimationFrame(animId); 
    trajectoryData = []; 
    isSimulating = false;
    setupCanvas(); 
};

setupCanvas();