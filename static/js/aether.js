// --- CONFIGURATION ---
let currentMode = 'sms';

// LOCAL PATHS
const LOTTIE = {
    idle: "/static/lottie/idle.json",
    scan: "/static/lottie/scan.json",
    safe: "/static/lottie/safe.json",
    danger: "/static/lottie/danger.json",
    warning: "/static/lottie/warning.json"
};

// --- ADVANCED 3D PARALLAX & GLARE ---
const panel = document.getElementById('glass-panel');
const glare = document.querySelector('.holo-glare');
const satellites = document.querySelectorAll('.satellite-widget');

document.addEventListener('mousemove', (e) => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    
    // Calculate normalized mouse position (-1 to 1)
    const x = (e.clientX - w / 2) / (w / 2);
    const y = (e.clientY - h / 2) / (h / 2);

    // 1. Tilt Main Panel (Subtle)
    panel.style.transform = `rotateY(${x * 5}deg) rotateX(${y * -5}deg)`;

    // 2. Move Satellites (Opposite direction for depth)
    satellites.forEach((sat, index) => {
        const depth = (index + 1) * 15; // Different speeds
        sat.style.transform = `translate(${x * -depth}px, ${y * -depth}px)`;
    });

    // 3. Move Glare (Follows mouse)
    // We adjust the gradient position based on mouse X/Y
    glare.style.opacity = 1;
    glare.style.background = `radial-gradient(circle at ${e.clientX}px ${e.clientY}px, rgba(255,255,255,0.6), transparent 40%)`;
});

// Hide glare when mouse leaves
document.addEventListener('mouseleave', () => {
    glare.style.opacity = 0;
});


// --- APP LOGIC ---
function setMode(mode) {
    currentMode = mode;
    document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
    event.currentTarget.classList.add('active');
    
    resetUI();
}

function resetUI() {
    const player = document.querySelector('lottie-player');
    const overlay = document.getElementById('result-overlay');
    
    overlay.classList.remove('visible');
    player.load(LOTTIE.idle);
    document.querySelector('.btn-fill').style.width = "0%";
}

async function analyze() {
    const input = document.getElementById('main-input').value;
    if(!input) return; // Simple validation

    const player = document.querySelector('lottie-player');
    const btnFill = document.querySelector('.btn-fill');
    
    // Cinematic Start
    btnFill.style.width = "40%";
    player.load(LOTTIE.scan);
    
    let endpoint = 'predict_sms';
    let payload = { message: input };
    if(currentMode === 'email') { endpoint = 'predict_email'; payload = { content: input }; }
    if(currentMode === 'phone') { endpoint = 'scan_phone'; payload = { number: input }; }

    try {
        const res = await fetch(`/${endpoint}`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        
        // Artificial delay for "Thinking" effect
        setTimeout(() => {
            btnFill.style.width = "100%";
            handleResult(data);
        }, 1200);

    } catch(e) {
        console.error(e);
        player.load(LOTTIE.warning);
    }
}

function handleResult(data) {
    const player = document.querySelector('lottie-player');
    const verdict = document.getElementById('verdict');
    const reason = document.getElementById('reason');
    const overlay = document.getElementById('result-overlay');
    
    // Use GSAP for smooth fade out/in of Lottie
    gsap.to(player, { opacity: 0, duration: 0.2, onComplete: () => {
        
        let color = "#10b981"; // Green

        if(data.result === "SPAM" || data.result === "MALICIOUS") {
            player.load(LOTTIE.danger);
            verdict.innerText = "THREAT DETECTED";
            color = "#ef4444"; // Red
        } else if (data.result === "DANGER") {
            player.load(LOTTIE.warning);
            verdict.innerText = "CAUTION";
            color = "#f59e0b"; // Orange
        } else {
            player.load(LOTTIE.safe);
            verdict.innerText = "SECURE";
        }

        verdict.style.color = color;
        reason.innerText = data.reason || `Confidence: ${data.confidence}%`;

        gsap.to(player, { opacity: 1, duration: 0.2 });
        overlay.classList.add('visible');
    }});
}