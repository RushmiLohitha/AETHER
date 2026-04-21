// --- THREE.JS SETUP ---
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
document.getElementById('canvas-container').appendChild(renderer.domElement);

// --- LIGHTING ---
const ambientLight = new THREE.AmbientLight(0x404040, 2);
scene.add(ambientLight);
const pointLight = new THREE.PointLight(0x00f3ff, 2, 100);
pointLight.position.set(10, 10, 10);
scene.add(pointLight);

// --- THE CORE (The "AI Brain") ---
// We use an Icosahedron because it looks techy
const geometry = new THREE.IcosahedronGeometry(2, 1); // Radius 2, Detail 1
const material = new THREE.MeshStandardMaterial({ 
    color: 0x000000, 
    wireframe: true,
    emissive: 0x00f3ff,
    emissiveIntensity: 0.5,
    roughness: 0.5,
    metalness: 0.9
});
const core = new THREE.Mesh(geometry, material);
scene.add(core);

// Inner Core (Glowing Center)
const innerGeo = new THREE.IcosahedronGeometry(1, 0);
const innerMat = new THREE.MeshBasicMaterial({ color: 0x00f3ff, wireframe: false });
const innerCore = new THREE.Mesh(innerGeo, innerMat);
scene.add(innerCore);

// Particle Ring (Orbiting Data)
const particlesGeo = new THREE.BufferGeometry();
const particleCount = 500;
const posArray = new Float32Array(particleCount * 3);

for(let i = 0; i < particleCount * 3; i++) {
    posArray[i] = (Math.random() - 0.5) * 15; // Spread 15
}
particlesGeo.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
const particlesMat = new THREE.PointsMaterial({
    size: 0.05,
    color: 0x00f3ff,
    transparent: true,
    opacity: 0.8
});
const particlesMesh = new THREE.Points(particlesGeo, particlesMat);
scene.add(particlesMesh);

camera.position.z = 8;

// --- STATE MANAGEMENT ---
let currentState = "IDLE"; // IDLE, SCANNING, DANGER, SAFE

// --- ANIMATION LOOP ---
const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);
    const time = clock.getElapsedTime();

    if(currentState === "IDLE") {
        core.rotation.y += 0.005;
        core.rotation.x += 0.002;
        particlesMesh.rotation.y -= 0.002;
        
        // Breathing effect
        const scale = 1 + Math.sin(time * 2) * 0.05;
        core.scale.set(scale, scale, scale);
    }
    else if (currentState === "SCANNING") {
        core.rotation.y += 0.1; // Fast Spin
        core.rotation.x += 0.05;
        particlesMesh.rotation.y -= 0.05;
        
        // Collapse particles in
        particlesMesh.scale.set(0.5, 0.5, 0.5); 
    }
    else if (currentState === "DANGER") {
        // Jagged movement
        core.rotation.z = Math.sin(time * 20) * 0.2; 
        core.rotation.y += 0.01;
        
        // Spike effect (simple scale pulse)
        const pulse = 1 + Math.abs(Math.sin(time * 10)) * 0.2;
        core.scale.set(pulse, pulse, pulse);
    }
    else if (currentState === "SAFE") {
        core.rotation.y += 0.01;
        // Smooth floating
        core.position.y = Math.sin(time) * 0.5;
    }

    renderer.render(scene, camera);
}
animate();

// --- UI LOGIC ---

function switchMode(id) {
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    
    // Find button (rough match)
    const buttons = document.querySelectorAll('.nav-item');
    if(id === 'sms') buttons[0].classList.add('active');
    if(id === 'email') buttons[1].classList.add('active');
    if(id === 'phone') buttons[2].classList.add('active');

    // Reset Core
    resetCore();
}

function resetCore() {
    currentState = "IDLE";
    gsap.to(material.emissive, {r:0, g:0.95, b:1, duration: 1}); // Blue
    gsap.to(innerMat.color, {r:0, g:0.95, b:1, duration: 1});
    gsap.to(particlesMat.color, {r:0, g:0.95, b:1, duration: 1});
    
    document.getElementById('result-panel').classList.remove('visible');
    document.getElementById('core-status').innerText = "IDLE";
}

async function processData(endpoint, inputId) {
    const val = document.getElementById(inputId).value;
    if(!val) return;

    // 1. TRIGGER SCAN ANIMATION
    currentState = "SCANNING";
    document.getElementById('core-status').innerText = "ANALYZING STREAM...";
    
    // Turn Yellow/White
    gsap.to(material.emissive, {r:1, g:1, b:1, duration: 0.5});
    gsap.to(innerMat.color, {r:1, g:1, b:1, duration: 0.5});

    try {
        const res = await fetch(`/${endpoint}`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(endpoint === 'scan_phone' ? { number: val } : 
                               (endpoint === 'predict_email' ? { content: val } : { message: val }))
        });
        const data = await res.json();

        // Simulate processing delay for dramatic effect
        setTimeout(() => {
            handleResult(data);
        }, 1500);

    } catch(e) {
        console.error(e);
        currentState = "IDLE";
    }
}

function handleResult(data) {
    const title = document.getElementById('verdict-title');
    const sub = document.getElementById('verdict-sub');
    const panel = document.getElementById('result-panel');

    panel.classList.add('visible');
    
    if(data.result === "SPAM" || data.result === "MALICIOUS") {
        // --- DANGER STATE ---
        currentState = "DANGER";
        document.getElementById('core-status').innerText = "THREAT DETECTED";
        
        // Turn Red
        gsap.to(material.emissive, {r:1, g:0, b:0.2, duration: 0.5});
        gsap.to(innerMat.color, {r:1, g:0, b:0, duration: 0.5});
        gsap.to(particlesMat.color, {r:1, g:0, b:0, duration: 0.5});

        title.innerText = "THREAT";
        title.style.color = "#ff003c";
        sub.innerText = "Malicious Pattern Identified";
        
    } else if (data.result === "DANGER") {
         // --- WARNING STATE ---
         currentState = "DANGER"; // Reuse danger motion but yellow color
         gsap.to(material.emissive, {r:1, g:0.8, b:0, duration: 0.5});
         gsap.to(innerMat.color, {r:1, g:0.8, b:0, duration: 0.5});
         
         title.innerText = "WARNING";
         title.style.color = "#ffcc00";
         sub.innerText = "High Risk Factors Found";

    } else {
        // --- SAFE STATE ---
        currentState = "SAFE";
        document.getElementById('core-status').innerText = "CLEAN";

        // Turn Green
        gsap.to(material.emissive, {r:0, g:1, b:0.5, duration: 0.5});
        gsap.to(innerMat.color, {r:0, g:1, b:0.5, duration: 0.5});
        gsap.to(particlesMat.color, {r:0, g:1, b:0.5, duration: 0.5});

        title.innerText = "SECURE";
        title.style.color = "#00ff9d";
        sub.innerText = "No Threats Detected";
    }
}

// Window Resize Handling
window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
});