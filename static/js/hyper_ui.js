// --- 1. UI INTERACTION LOGIC ---

function activateModule(moduleId) {
    // Switch tabs
    document.querySelectorAll('.module').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(el => el.classList.remove('active'));
    
    document.getElementById(moduleId).classList.add('active');
    // Find button that triggered this (rough match)
    const btns = document.querySelectorAll('.nav-btn');
    if(moduleId === 'sms') btns[0].classList.add('active');
    if(moduleId === 'email') btns[1].classList.add('active');
    if(moduleId === 'phone') btns[2].classList.add('active');
}

async function engageSystem(endpoint, inputId) {
    const inputVal = document.getElementById(inputId).value;
    if(!inputVal) { alert(">> INPUT STREAM EMPTY"); return; }

    const outputPanel = document.getElementById('output-panel');
    const verdict = document.getElementById('verdict-text');
    const detail = document.getElementById('detail-text');
    const bar = document.getElementById('conf-bar');

    // UI: Scanning State
    outputPanel.classList.remove('output-visible');
    verdict.innerText = "DECRYPTING...";
    verdict.className = "verdict warning";
    detail.innerText = "Analyzing Packets...";
    bar.style.width = "0%";
    
    // Play sound effect (optional/browser policy dependent)
    // const audio = new Audio('/static/scan.mp3'); audio.play();

    try {
        const response = await fetch(`/${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(endpoint === 'scan_phone' ? { number: inputVal } : 
                               (endpoint === 'predict_email' ? { content: inputVal } : { message: inputVal }))
        });
        const data = await response.json();

        // UI: Result Reveal with Delay for effect
        setTimeout(() => {
            outputPanel.classList.add('output-visible');
            
            // "Hacker" Text Scramble Effect
            scrambleText(verdict, data.result);
            
            detail.innerText = data.reason || `Confidence: ${data.confidence}%`;
            
            // Color Logic
            if(data.result === "SPAM" || data.result === "MALICIOUS") {
                verdict.className = "verdict danger";
                bar.style.backgroundColor = "var(--neon-red)";
            } else if (data.result === "ANOMALOUS") {
                verdict.className = "verdict warning";
                bar.style.backgroundColor = "var(--neon-yellow)";
            } else {
                verdict.className = "verdict safe";
                bar.style.backgroundColor = "var(--neon-green)";
            }

            // Bar Animation
            const level = data.risk || data.confidence || 99;
            bar.style.width = `${level}%`;

        }, 800); // 800ms "Processing" delay

    } catch (error) {
        console.error(error);
        verdict.innerText = "SYS ERROR";
    }
}

// "Hacker" Text Scramble Effect
function scrambleText(element, finalText) {
    let iterations = 0;
    const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
    const interval = setInterval(() => {
        element.innerText = finalText
            .split("")
            .map((letter, index) => {
                if(index < iterations) return finalText[index];
                return letters[Math.floor(Math.random() * 26)];
            })
            .join("");
        
        if(iterations >= finalText.length) clearInterval(interval);
        iterations += 1/2; 
    }, 50);
}


// --- 2. BACKGROUND 3D ANIMATION (The "World" Canvas) ---
const canvas = document.getElementById('world');
const ctx = canvas.getContext('2d');

let width, height;
let stars = [];

function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
}
window.onresize = resize;
resize();

// Create Stars/Particles
for(let i=0; i<300; i++) {
    stars.push({
        x: Math.random() * width - width/2,
        y: Math.random() * height - height/2,
        z: Math.random() * 1000 
    });
}

function drawWorld() {
    // Clear with trail effect
    ctx.fillStyle = "rgba(5, 5, 5, 0.4)"; 
    ctx.fillRect(0, 0, width, height);

    ctx.translate(width/2, height/2);

    for(let star of stars) {
        // Move star towards screen
        star.z -= 5; // Speed
        if(star.z <= 0) {
            star.z = 1000;
            star.x = Math.random() * width - width/2;
            star.y = Math.random() * height - height/2;
        }

        // Project 3D to 2D
        const k = 128.0 / star.z;
        const px = star.x * k;
        const py = star.y * k;

        // Draw star
        const size = (1 - star.z / 1000) * 4;
        ctx.beginPath();
        ctx.fillStyle = "#00f3ff";
        ctx.arc(px, py, size, 0, Math.PI*2);
        ctx.fill();
        
        // Draw line to create "Warp" effect if close
        if(star.z < 500) {
            ctx.beginPath();
            ctx.strokeStyle = "rgba(0, 243, 255, 0.2)";
            ctx.lineWidth = 1;
            ctx.moveTo(px, py);
            ctx.lineTo(px * 1.1, py * 1.1); // Trail
            ctx.stroke();
        }
    }

    ctx.translate(-width/2, -height/2);
    requestAnimationFrame(drawWorld);
}

drawWorld();