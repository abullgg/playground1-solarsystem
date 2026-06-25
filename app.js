// ==========================================================================
// STARFIELD BACKGROUND PARTICLES ENGINE
// ==========================================================================
const starCanvas = document.getElementById('starfield');
const starCtx = starCanvas.getContext('2d');

let stars = [];
const STAR_COUNT = 120;

function resizeStarCanvas() {
    starCanvas.width = window.innerWidth;
    starCanvas.height = window.innerHeight;
    initStars();
}

class BackgroundStar {
    constructor() {
        this.x = Math.random() * starCanvas.width;
        this.y = Math.random() * starCanvas.height;
        this.size = Math.random() * 1.1 + 0.3;
        this.alpha = Math.random() * 0.6 + 0.3;
        this.speed = Math.random() * 0.04 + 0.01;
    }
    update() {
        this.x -= this.speed;
        if (this.x < 0) {
            this.x = starCanvas.width;
            this.y = Math.random() * starCanvas.height;
        }
    }
    draw() {
        starCtx.beginPath();
        starCtx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        starCtx.fillStyle = '#ffffff';
        starCtx.globalAlpha = this.alpha;
        starCtx.fill();
    }
}

function initStars() {
    stars = [];
    for (let i = 0; i < STAR_COUNT; i++) {
        stars.push(new BackgroundStar());
    }
}

function animateBackgroundStars() {
    starCtx.clearRect(0, 0, starCanvas.width, starCanvas.height);
    stars.forEach(star => {
        star.update();
        star.draw();
    });
    requestAnimationFrame(animateBackgroundStars);
}

window.addEventListener('resize', resizeStarCanvas);
resizeStarCanvas();
animateBackgroundStars();


// ==========================================================================
// INTERACTIVE ORRERY ENGINE (Sun, Orbiting Planets, Asteroid Belt)
// ==========================================================================
const orreryCanvas = document.getElementById('orreryCanvas');
const ctx = orreryCanvas.getContext('2d');

// State vectors
let zoom = 1.0;
let targetZoom = 1.0;
let panX = 0;
let panY = 0;
let targetPanX = 0;
let targetPanY = 0;
let isDragging = false;
let startDragX = 0;
let startDragY = 0;
let activePlanetKey = 'sun';
let cameraMode = 'focus'; // 'free' or 'focus'
let globalSpeedMultiplier = 1.0;

const zoomPercent = document.getElementById('zoomPercent');
const detailsSidebar = document.getElementById('detailsSidebar');

function resizeOrrery() {
    // Canvas sizing fallback safeguards if parent layout isn't calculated yet
    orreryCanvas.width = orreryCanvas.parentElement.clientWidth || window.innerWidth * 0.6;
    orreryCanvas.height = orreryCanvas.parentElement.clientHeight || window.innerHeight;
}
window.addEventListener('resize', resizeOrrery);
resizeOrrery();

// Celestial config vectors
const planetsConfig = {
    sun: { name: 'The Sun', radius: 18, orbit: 0, speed: 0, color: '#ffd000', zoomLvl: 1.0 },
    mercury: { name: 'Mercury', radius: 3.5, orbit: 45, speed: 0.04, color: '#a6a6b8', zoomLvl: 2.5 },
    venus: { name: 'Venus', radius: 5.2, orbit: 75, speed: 0.018, color: '#eab308', zoomLvl: 2.2 },
    earth: { name: 'Earth', radius: 5.8, orbit: 105, speed: 0.011, color: '#3b82f6', zoomLvl: 1.9 },
    mars: { name: 'Mars', radius: 4.8, orbit: 135, speed: 0.0085, color: '#ef4444', zoomLvl: 1.7 },
    jupiter: { name: 'Jupiter', radius: 12.5, orbit: 215, speed: 0.0035, color: '#f97316', zoomLvl: 1.1 },
    saturn: { name: 'Saturn', radius: 10.5, orbit: 270, speed: 0.0022, color: '#eab308', hasRings: true, zoomLvl: 0.95 },
    uranus: { name: 'Uranus', radius: 7.8, orbit: 330, speed: 0.0011, color: '#06b6d4', hasRings: true, zoomLvl: 0.78 },
    neptune: { name: 'Neptune', radius: 7.5, orbit: 385, speed: 0.0006, color: '#2563eb', zoomLvl: 0.65 }
};

const planetKeys = Object.keys(planetsConfig);

// Initialize orbiting positions (angles)
const planetAngles = {};
planetKeys.forEach(key => {
    planetAngles[key] = Math.random() * Math.PI * 2;
});

// Initialize Asteroid Belt particles (between Mars [135] and Jupiter [215])
const asteroids = [];
const ASTEROID_COUNT = 180;
for (let i = 0; i < ASTEROID_COUNT; i++) {
    const orbitRadius = 158 + Math.random() * 34; // Spanned cleanly
    const angle = Math.random() * Math.PI * 2;
    const speed = (0.006 + Math.random() * 0.002) * (135 / orbitRadius); // Keplerian speed scaling
    const size = Math.random() * 1.3 + 0.3;
    const brightness = Math.random() * 0.4 + 0.25;
    asteroids.push({ radius: orbitRadius, angle, speed, size, brightness });
}

// Compute dynamic planet rendering positions
function getPlanetScreenPosition(key) {
    const p = planetsConfig[key];
    if (key === 'sun') {
        return { x: orreryCanvas.width / 2 + panX, y: orreryCanvas.height / 2 + panY };
    }
    const angle = planetAngles[key];
    const x = orreryCanvas.width / 2 + panX + Math.cos(angle) * p.orbit * zoom;
    const y = orreryCanvas.height / 2 + panY + Math.sin(angle) * p.orbit * zoom;
    return { x, y };
}

// Orrery Rendering Loop
function drawOrrery() {
    ctx.clearRect(0, 0, orreryCanvas.width, orreryCanvas.height);
    
    const centerX = orreryCanvas.width / 2 + panX;
    const centerY = orreryCanvas.height / 2 + panY;

    // 1. Draw Orbit Lines
    planetKeys.forEach(key => {
        const p = planetsConfig[key];
        if (p.orbit > 0) {
            ctx.beginPath();
            ctx.arc(centerX, centerY, p.orbit * zoom, 0, Math.PI * 2);
            ctx.strokeStyle = activePlanetKey === key ? 'rgba(0, 243, 255, 0.45)' : 'rgba(255, 255, 255, 0.05)';
            ctx.lineWidth = activePlanetKey === key ? 1.5 : 1;
            if (activePlanetKey === key) {
                ctx.setLineDash([6, 4]);
            } else {
                ctx.setLineDash([]);
            }
            ctx.stroke();
        }
    });

    // 2. Draw Asteroid Belt
    ctx.setLineDash([]);
    asteroids.forEach(ast => {
        ast.angle += ast.speed * globalSpeedMultiplier;
        const ax = centerX + Math.cos(ast.angle) * ast.radius * zoom;
        const ay = centerY + Math.sin(ast.angle) * ast.radius * zoom;
        
        ctx.beginPath();
        ctx.arc(ax, ay, ast.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${ast.brightness})`;
        ctx.fill();
    });

    // 3. Draw The Sun (Glowing Center)
    const sunPos = getPlanetScreenPosition('sun');
    const sunGlow = ctx.createRadialGradient(
        sunPos.x, sunPos.y, 2, 
        sunPos.x, sunPos.y, planetsConfig.sun.radius * 2.2 * zoom
    );
    sunGlow.addColorStop(0, '#ffffff');
    sunGlow.addColorStop(0.2, '#ffe600');
    sunGlow.addColorStop(0.5, 'rgba(255, 140, 0, 0.45)');
    sunGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    
    ctx.beginPath();
    ctx.arc(sunPos.x, sunPos.y, planetsConfig.sun.radius * 2.2 * zoom, 0, Math.PI * 2);
    ctx.fillStyle = sunGlow;
    ctx.fill();

    // 4. Update and Draw Orbiting Planets
    planetKeys.forEach(key => {
        const p = planetsConfig[key];
        if (key !== 'sun') {
            planetAngles[key] += p.speed * globalSpeedMultiplier;
        }

        const pos = getPlanetScreenPosition(key);

        // Satellites rings (Saturn & Uranus)
        if (p.hasRings) {
            ctx.save();
            ctx.translate(pos.x, pos.y);
            ctx.scale(1.5, 0.45);
            ctx.beginPath();
            ctx.arc(0, 0, p.radius * 1.5 * zoom, 0, Math.PI * 2);
            ctx.strokeStyle = activePlanetKey === key ? 'rgba(0, 243, 255, 0.8)' : 'rgba(255, 255, 255, 0.22)';
            ctx.lineWidth = 1.5 * zoom;
            ctx.stroke();
            ctx.restore();
        }

        // Draw Planet Circle
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, p.radius * zoom, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        
        if (activePlanetKey === key) {
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#00f3ff';
        }
        ctx.fill();
        ctx.shadowBlur = 0; // reset shadow

        // Label Planet Names
        if (zoom > 0.5) {
            ctx.font = `600 ${Math.max(9, 10 * zoom)}px Space Grotesk`;
            ctx.fillStyle = activePlanetKey === key ? '#00f3ff' : 'rgba(255, 255, 255, 0.55)';
            ctx.fillText(p.name, pos.x + (p.radius + 5) * zoom, pos.y + 3);
        }
    });

    // 5. Apply smooth tracking camera updates
    zoom += (targetZoom - zoom) * 0.08;
    zoomPercent.textContent = `${Math.round(zoom * 100)}%`;

    if (cameraMode === 'focus') {
        const p = planetsConfig[activePlanetKey];
        if (activePlanetKey === 'sun') {
            targetPanX = 0;
            targetPanY = 0;
        } else {
            const angle = planetAngles[activePlanetKey];
            targetPanX = -Math.cos(angle) * p.orbit * zoom;
            targetPanY = -Math.sin(angle) * p.orbit * zoom;
        }
    }
    
    panX += (targetPanX - panX) * 0.08;
    panY += (targetPanY - panY) * 0.08;

    requestAnimationFrame(drawOrrery);
}

// Start simulation loop
requestAnimationFrame(drawOrrery);


// ==========================================================================
// SCROLL DETECTION (Right Sidebar scrolling controls celestial camera)
// ==========================================================================
let isScrollingProgrammatically = false;
let scrollTimeout = null;

detailsSidebar.addEventListener('scroll', () => {
    if (isScrollingProgrammatically) return;

    // Detect active planet card in view
    const scrollPos = detailsSidebar.scrollTop;
    const cardHeight = detailsSidebar.clientHeight || window.innerHeight;
    const index = Math.round(scrollPos / cardHeight);
    const key = planetKeys[index];

    if (key && activePlanetKey !== key) {
        updateActiveState(key);
    }
});

function updateActiveState(key) {
    activePlanetKey = key;

    // Apply active class to cards (fade-in specular styles)
    document.querySelectorAll('.planet-card').forEach(card => {
        if (card.getAttribute('data-planet') === key) {
            card.classList.add('active');
        } else {
            card.classList.remove('active');
        }
    });

    // Sync sidebar Nav links active glows
    document.querySelectorAll('.nav-item').forEach(item => {
        if (item.getAttribute('data-planet') === key) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });

    // Sync camera focus values
    if (cameraMode === 'focus') {
        targetZoom = planetsConfig[key].zoomLvl;
    }
}

// Initial state trigger
setTimeout(() => {
    updateActiveState('sun');
}, 100);


// ==========================================================================
// MOUSE DRAGGING & ZOOM INPUTS ON CANVAS
// ==========================================================================
orreryCanvas.addEventListener('mousedown', (e) => {
    isDragging = true;
    startDragX = e.clientX - panX;
    startDragY = e.clientY - panY;
    if (cameraMode === 'focus') {
        cameraMode = 'free';
        document.getElementById('btnFree').classList.add('active');
        document.getElementById('btnFocus').classList.remove('active');
    }
});

window.addEventListener('mousemove', (e) => {
    if (isDragging) {
        targetPanX = e.clientX - startDragX;
        targetPanY = e.clientY - startDragY;
    }
});

window.addEventListener('mouseup', () => {
    isDragging = false;
});

// Scroll zooming on canvas directly
orreryCanvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 0.85;
    targetZoom = Math.min(Math.max(0.18, targetZoom * factor), 4.5);
}, { passive: false });

// Click planet circle selector on canvas
orreryCanvas.addEventListener('click', (e) => {
    const rect = orreryCanvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    let clickedKey = null;
    let closestDist = 25;

    planetKeys.forEach(key => {
        const pos = getPlanetScreenPosition(key);
        const dist = Math.hypot(clickX - pos.x, clickY - pos.y);
        
        const clickRadius = key === 'sun' ? planetsConfig.sun.radius * 2 : planetsConfig[key].radius * 2.5 * zoom;
        if (dist < Math.max(clickRadius, closestDist)) {
            clickedKey = key;
        }
    });

    if (clickedKey) {
        navigateToPlanet(clickedKey);
    }
});

function navigateToPlanet(key) {
    isScrollingProgrammatically = true;
    
    // Select the card to scroll to
    const targetCard = document.querySelector(`.planet-card[data-planet="${key}"]`);
    if (targetCard) {
        detailsSidebar.scrollTo({
            top: targetCard.offsetTop,
            behavior: 'smooth'
        });
    }

    updateActiveState(key);

    // Timeout releases programmatic scroll block once animation resolves
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
        isScrollingProgrammatically = false;
    }, 800);
}


// ==========================================================================
// CONTROL PANEL HOOKS
// ==========================================================================
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        const planetKey = item.getAttribute('data-planet');
        navigateToPlanet(planetKey);
    });
});

// Orbit speeds multipliers
const speedSlider = document.getElementById('speedSlider');
const speedValue = document.getElementById('speedValue');

speedSlider.addEventListener('input', (e) => {
    globalSpeedMultiplier = parseFloat(e.target.value);
    speedValue.textContent = `${globalSpeedMultiplier.toFixed(1)}x`;

    // Speed up rotating 3D closeups
    document.querySelectorAll('[class$="-surface"]').forEach(surf => {
        let base = 20;
        if (surf.classList.contains('sun-surface')) base = 35;
        if (surf.classList.contains('venus-surface')) base = 50;
        if (surf.classList.contains('earth-clouds')) base = 14;
        
        surf.style.animationDuration = globalSpeedMultiplier === 0 ? '0s' : `${base / globalSpeedMultiplier}s`;
    });
});

// Camera Focus controls
const btnFree = document.getElementById('btnFree');
const btnFocus = document.getElementById('btnFocus');

btnFree.addEventListener('click', () => {
    btnFree.classList.add('active');
    btnFocus.classList.remove('active');
    cameraMode = 'free';
});

btnFocus.addEventListener('click', () => {
    btnFocus.classList.add('active');
    btnFree.classList.remove('active');
    cameraMode = 'focus';
    
    // Zoom in on focused planet
    targetZoom = planetsConfig[activePlanetKey].zoomLvl;
});


// ==========================================================================
// SPACE AMBIENCE SOUND SYNTHESIZER
// ==========================================================================
const audioToggle = document.getElementById('audioToggle');
let audioCtx = null;
let ambientOsc = null;
let filter = null;
let gainNode = null;
let isMuted = true;

function createSynthSound() {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    
    ambientOsc = audioCtx.createOscillator();
    ambientOsc.type = 'sawtooth';
    ambientOsc.frequency.setValueAtTime(55, audioCtx.currentTime); // Low A hum
    
    filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, audioCtx.currentTime);
    filter.Q.setValueAtTime(4.0, audioCtx.currentTime);
    
    const lfo = audioCtx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.08, audioCtx.currentTime);
    const lfoGain = audioCtx.createGain();
    lfoGain.gain.setValueAtTime(60, audioCtx.currentTime);
    
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    
    gainNode = audioCtx.createGain();
    gainNode.gain.setValueAtTime(0.0, audioCtx.currentTime);
    
    ambientOsc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    ambientOsc.start();
    lfo.start();
}

audioToggle.addEventListener('click', () => {
    if (isMuted) {
        if (!audioCtx) {
            createSynthSound();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        gainNode.gain.linearRampToValueAtTime(0.15, audioCtx.currentTime + 1.2);
        audioToggle.classList.remove('muted');
        audioToggle.querySelector('span').textContent = 'AMB-ON';
        isMuted = false;
    } else {
        gainNode.gain.linearRampToValueAtTime(0.0, audioCtx.currentTime + 0.6);
        audioToggle.classList.add('muted');
        audioToggle.querySelector('span').textContent = 'MUTED';
        isMuted = true;
    }
});
