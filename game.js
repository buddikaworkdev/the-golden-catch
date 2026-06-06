const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// UI Elements
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");
const settingsBtn = document.getElementById("settingsBtn");
const settingsModal = document.getElementById("settingsModal");
const closeSettings = document.getElementById("closeSettings");
const speedRange = document.getElementById("speedRange");
const difficultySelect = document.getElementById("difficultySelect");
const resetSettingsBtn = document.getElementById("resetSettingsBtn"); 

// Modal Elements
const confirmModal = document.getElementById("confirmModal");
const confirmYes = document.getElementById("confirmYes");
const confirmNo = document.getElementById("confirmNo");

const resetConfirmModal = document.getElementById("resetConfirmModal");
const resetYes = document.getElementById("resetYes");
const resetNo = document.getElementById("resetNo");

// --- WEB AUDIO API (Procedural Sound Effects) ---
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx = new AudioContext();

function playSound(type) {
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    if (type === 'catch') {
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.1);
        
    } else if (type === 'miss') {
        oscillator.type = 'sawtooth';
        oscillator.frequency.setValueAtTime(150, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.2);
        
    } else if (type === 'levelup') {
        oscillator.type = 'triangle';
        oscillator.frequency.setValueAtTime(440.00, audioCtx.currentTime);        
        oscillator.frequency.setValueAtTime(554.37, audioCtx.currentTime + 0.1);  
        oscillator.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.2);  
        oscillator.frequency.setValueAtTime(880.00, audioCtx.currentTime + 0.3);  
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.5);
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.5);
        
    } else if (type === 'highscore') {
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(523.25, audioCtx.currentTime);       
        oscillator.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.1); 
        oscillator.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.2); 
        oscillator.frequency.setValueAtTime(1046.50, audioCtx.currentTime + 0.3); 
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.6);
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.6);
    }
}

// Player and Object properties
let player = { x: 170, y: 440, width: 60, height: 40, speed: 5, dx: 0 };
let fallingObject = { x: Math.random() * 380, y: -30, width: 24, height: 24, speed: 2 };
let particles = [];
let shakeFrames = 0; 

// --- GAME STATE & LOCAL STORAGE ---
let score = 0, level = 1, lives = 3;
let highScore = localStorage.getItem("catchBoxHighScore") ? parseInt(localStorage.getItem("catchBoxHighScore")) : 0;

let hasBeatenHighScore = false;
let highScoreMessageTimer = 0; 

const maxLevel = 10, scorePerLevel = 20;
let isGameOver = false, isPaused = false; 

let baseSpeed = 2, speedMultiplier = 0.5, currentDifficulty = "medium", pendingDifficulty = null; 

const inGameRestartBtn = { x: canvas.width / 2 - 80, y: canvas.height / 2 + 80, w: 160, h: 40 };

// --- KEYBOARD CONTROLS ---
document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") player.dx = -player.speed;
    if (e.key === "ArrowRight") player.dx = player.speed;

    if (e.code === "Space") {
        e.preventDefault(); 
        if (isGameOver) restartGame();
        else if (settingsModal.style.display !== "block" && confirmModal.style.display !== "block" && resetConfirmModal.style.display !== "block") {
            isPaused = !isPaused;
            pauseBtn.style.display = isPaused ? "none" : "inline-block";
            resumeBtn.style.display = isPaused ? "inline-block" : "none";
        }
    }
    if (e.code === "Enter") {
        e.preventDefault();
        if (resetConfirmModal.style.display === "block") resetYes.click();
        else if (confirmModal.style.display === "block") confirmYes.click();
        else if (settingsModal.style.display === "block") closeSettings.click();
    }
});

document.addEventListener("keyup", (e) => { 
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") player.dx = 0; 
});

// UI Event Listeners
pauseBtn.addEventListener("click", () => { isPaused = true; pauseBtn.style.display = "none"; resumeBtn.style.display = "inline-block"; });
resumeBtn.addEventListener("click", () => { isPaused = false; resumeBtn.style.display = "none"; pauseBtn.style.display = "inline-block"; });
settingsBtn.addEventListener("click", () => { isPaused = true; settingsModal.style.display = "block"; });
closeSettings.addEventListener("click", () => { settingsModal.style.display = "none"; isPaused = false; });
speedRange.addEventListener("input", (e) => player.speed = parseInt(e.target.value));
difficultySelect.addEventListener("change", (e) => { pendingDifficulty = e.target.value; confirmModal.style.display = "block"; });

// Difficulty Confirmation Logic
confirmYes.addEventListener("click", () => {
    currentDifficulty = pendingDifficulty;
    if (currentDifficulty === "easy") { baseSpeed = 1; speedMultiplier = 0.3; }
    else if (currentDifficulty === "medium") { baseSpeed = 2; speedMultiplier = 0.5; }
    else if (currentDifficulty === "hard") { baseSpeed = 3.5; speedMultiplier = 0.8; }
    restartGame();
    confirmModal.style.display = "none"; settingsModal.style.display = "none"; isPaused = false;
});
confirmNo.addEventListener("click", () => { difficultySelect.value = currentDifficulty; confirmModal.style.display = "none"; });

// Reset Button Logic
resetSettingsBtn.addEventListener("click", () => {
    resetConfirmModal.style.display = "block"; // Show custom modal instead of browser prompt
});

resetYes.addEventListener("click", () => {
    // Clear Local Storage
    localStorage.removeItem("catchBoxHighScore");
    highScore = 0;
    
    // Reset defaults
    player.speed = 5;
    speedRange.value = 5;
    
    currentDifficulty = "medium";
    difficultySelect.value = "medium";
    baseSpeed = 2; 
    speedMultiplier = 0.5;
    
    // Restart the game completely fresh
    restartGame();
    
    // Close modals
    resetConfirmModal.style.display = "none";
    settingsModal.style.display = "none";
    isPaused = false;
    resumeBtn.style.display = "none";
    pauseBtn.style.display = "inline-block";
});

resetNo.addEventListener("click", () => {
    resetConfirmModal.style.display = "none"; // Hide custom modal
});

function restartGame() { 
    isGameOver = false; 
    isPaused = false; 
    score = 0; 
    level = 1; 
    lives = 3; 
    particles = []; 
    hasBeatenHighScore = false; 
    highScoreMessageTimer = 0;
    resetObject(); 
}

// Mouse interactions
canvas.addEventListener("click", (e) => {
    if (isGameOver) {
        const rect = canvas.getBoundingClientRect();
        const clickX = e.clientX - rect.left, clickY = e.clientY - rect.top;
        if (clickX >= inGameRestartBtn.x && clickX <= inGameRestartBtn.x + inGameRestartBtn.w && clickY >= inGameRestartBtn.y && clickY <= inGameRestartBtn.y + inGameRestartBtn.h) restartGame();
    }
});

canvas.addEventListener("mousemove", (e) => {
    if (isGameOver) {
        const rect = canvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left, mouseY = e.clientY - rect.top;
        canvas.style.cursor = (mouseX >= inGameRestartBtn.x && mouseX <= inGameRestartBtn.x + inGameRestartBtn.w && mouseY >= inGameRestartBtn.y && mouseY <= inGameRestartBtn.y + inGameRestartBtn.h) ? "pointer" : "default";
    } else {
        canvas.style.cursor = "default";
    }
});

// Particle Effect
function createParticles(x, y) {
    for (let i = 0; i < 20; i++) {
        particles.push({ 
            x: x + 12, y: y + 12, 
            vx: (Math.random() - 0.5) * 8, vy: (Math.random() - 0.5) * 8, 
            life: 1.0, decay: Math.random() * 0.05 + 0.02, size: Math.random() * 4 + 1 
        });
    }
}

// Main Game Logic Update
function update() {
    if (isGameOver || isPaused) return; 
    
    player.x = Math.max(0, Math.min(player.x + player.dx, canvas.width - player.width));
    fallingObject.y += fallingObject.speed;
    
    particles.forEach((p, i) => { p.x += p.vx; p.y += p.vy; p.life -= p.decay; if (p.life <= 0) particles.splice(i, 1); });

    // Collision Detection
    if (fallingObject.y + 24 > player.y && fallingObject.x < player.x + player.width && fallingObject.x + 24 > player.x) { 
        createParticles(fallingObject.x, fallingObject.y); 
        score++; 
        
        let playedSpecialSound = false; 

        // Check for new High Score
        if (score > highScore) {
            if (highScore > 0 && !hasBeatenHighScore) {
                hasBeatenHighScore = true;
                highScoreMessageTimer = 120; 
                playSound('highscore');
                playedSpecialSound = true;
            }
            highScore = score;
            localStorage.setItem("catchBoxHighScore", highScore);
        }
        
        // Level up logic
        if (score % scorePerLevel === 0 && level < maxLevel) {
            level++; 
            if (!playedSpecialSound) {
                playSound('levelup'); 
                playedSpecialSound = true;
            }
        } 
        
        if (!playedSpecialSound) {
            playSound('catch'); 
        }
        
        resetObject();
    }
    
    // Object missed
    if (fallingObject.y > canvas.height) { 
        lives--; 
        playSound('miss'); 
        shakeFrames = 15; 
        if (lives <= 0) { isGameOver = true; shakeFrames = 30; } 
        else resetObject(); 
    }
}

function resetObject() { fallingObject.y = -30; fallingObject.x = Math.random() * (canvas.width - 24); fallingObject.speed = baseSpeed + (level * speedMultiplier); }

// --- GRAPHICS & DRAWING ---
function drawBackground() {
    let bgGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    bgGradient.addColorStop(0, "#1a252f"); 
    bgGradient.addColorStop(1, "#2c3e50"); 
    ctx.fillStyle = bgGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
    for(let i = 20; i < canvas.width; i += 80) ctx.fillRect(i, 50, 40, canvas.height);
    
    ctx.fillStyle = "#34495e";
    ctx.beginPath();
    ctx.moveTo(0, 50);
    ctx.lineTo(canvas.width / 2, 10);
    ctx.lineTo(canvas.width, 50);
    ctx.closePath();
    ctx.fill();
}

function drawBucket(x, y, w, h) {
    let bucketGradient = ctx.createLinearGradient(x, y, x + w, y);
    bucketGradient.addColorStop(0, "#7f8c8d");
    bucketGradient.addColorStop(0.5, "#bdc3c7");
    bucketGradient.addColorStop(1, "#95a5a6");

    ctx.beginPath();
    ctx.moveTo(x, y); 
    ctx.lineTo(x + w, y); 
    ctx.lineTo(x + w - 10, y + h); 
    ctx.lineTo(x + 10, y + h); 
    ctx.closePath();
    ctx.fillStyle = bucketGradient; 
    ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 10;
    ctx.fill(); ctx.shadowBlur = 0; 
    ctx.lineWidth = 2; ctx.strokeStyle = "#2c3e50"; ctx.stroke();

    ctx.beginPath(); ctx.arc(x + w / 2, y, w / 2, Math.PI, 0); ctx.lineWidth = 3; ctx.strokeStyle = "#ecf0f1"; ctx.stroke();
    ctx.fillStyle = "#2c3e50"; ctx.font = "bold 20px 'Poppins', sans-serif"; ctx.textAlign = "center"; ctx.fillText("$", x + w / 2, y + h - 10); ctx.textAlign = "left"; 
}

function drawCoin(x, y, w) {
    let radius = w / 2, centerX = x + radius, centerY = y + radius;
    let coinGradient = ctx.createRadialGradient(centerX - 4, centerY - 4, 2, centerX, centerY, radius);
    coinGradient.addColorStop(0, "#fff59d"); coinGradient.addColorStop(0.6, "#f1c40f"); coinGradient.addColorStop(1, "#f39c12"); 

    ctx.beginPath(); ctx.arc(centerX, centerY, radius, 0, Math.PI * 2); ctx.fillStyle = coinGradient;
    ctx.shadowColor = "#f1c40f"; ctx.shadowBlur = 10; ctx.fill(); ctx.shadowBlur = 0; 
    ctx.lineWidth = 1.5; ctx.strokeStyle = "#e67e22"; ctx.stroke();
    ctx.beginPath(); ctx.arc(centerX, centerY, radius * 0.7, 0, Math.PI * 2); ctx.strokeStyle = "#d35400"; ctx.stroke();
    ctx.fillStyle = "#d35400"; ctx.font = "bold 14px 'Poppins', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("$", centerX, centerY);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
}

function draw() {
    ctx.save();
    if (shakeFrames > 0 && !isPaused) { ctx.translate((Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10); shakeFrames--; }
    ctx.clearRect(0, 0, canvas.width, canvas.height); 
    drawBackground(); 

    particles.forEach(p => { ctx.globalAlpha = p.life; ctx.fillStyle = "#f1c40f"; ctx.shadowColor = "#f1c40f"; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; });
    ctx.globalAlpha = 1.0; 

    drawBucket(player.x, player.y, player.width, player.height); 
    drawCoin(fallingObject.x, fallingObject.y, fallingObject.width); 

    // Draw UI Text
    ctx.shadowColor = "rgba(0,0,0,0.8)"; ctx.shadowBlur = 4;
    ctx.fillStyle = "#ecf0f1"; ctx.font = "bold 18px 'Poppins', sans-serif"; ctx.fillText("Score: " + score, 15, 30);
    ctx.fillStyle = "#e74c3c"; ctx.fillText("Lives: " + "❤️".repeat(lives), 15, 55);
    ctx.fillStyle = "#f1c40f"; ctx.fillText("Level: " + level + " / " + maxLevel, 280, 30);
    ctx.fillStyle = "#2ecc71"; ctx.fillText("Best: " + highScore, 280, 55); 
    ctx.shadowBlur = 0;

    // Draw High Score Celebration during gameplay
    if (highScoreMessageTimer > 0 && !isPaused && !isGameOver) {
        ctx.save();
        ctx.fillStyle = (highScoreMessageTimer % 20 < 10) ? "#f1c40f" : "#e74c3c"; 
        ctx.font = "bold 24px 'Poppins', sans-serif";
        ctx.textAlign = "center";
        ctx.shadowColor = "#f1c40f";
        ctx.shadowBlur = 15;
        ctx.fillText("🎉 NEW HIGH SCORE! 🎉", canvas.width / 2, 100);
        ctx.restore();
        highScoreMessageTimer--;
    }

    if (isPaused && !isGameOver && settingsModal.style.display !== "block") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.7)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "white"; ctx.font = "bold 40px 'Poppins', sans-serif"; ctx.textAlign = "center"; 
        ctx.shadowColor = "#3498db"; ctx.shadowBlur = 20; ctx.fillText("PAUSED", canvas.width / 2, canvas.height / 2); ctx.shadowBlur = 0; ctx.textAlign = "left"; 
    }

    if (isGameOver) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.85)"; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = "center"; 
        
        if (hasBeatenHighScore) {
            ctx.fillStyle = "#2ecc71";
            ctx.font = "bold 22px 'Poppins', sans-serif";
            ctx.shadowColor = "#2ecc71"; ctx.shadowBlur = 15;
            ctx.fillText("🎉 Congratulations! New High Score! 🎉", canvas.width / 2, canvas.height / 2 - 70);
            ctx.shadowBlur = 0;
        }

        ctx.fillStyle = "#e74c3c"; ctx.font = "bold 45px 'Poppins', sans-serif"; ctx.shadowColor = "red"; ctx.shadowBlur = 20; ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2 - 20); ctx.shadowBlur = 0;
        
        ctx.fillStyle = "white"; ctx.font = "bold 20px 'Poppins', sans-serif"; 
        ctx.fillText("Total Cash Collected: $" + score, canvas.width / 2, canvas.height / 2 + 20);
        
        ctx.fillStyle = "#f1c40f"; ctx.font = "bold 18px 'Poppins', sans-serif"; 
        ctx.fillText("All-Time Best: $" + highScore, canvas.width / 2, canvas.height / 2 + 45);

        let btnGrad = ctx.createLinearGradient(inGameRestartBtn.x, inGameRestartBtn.y, inGameRestartBtn.x, inGameRestartBtn.y + inGameRestartBtn.h);
        btnGrad.addColorStop(0, "#2ecc71"); btnGrad.addColorStop(1, "#27ae60");
        ctx.fillStyle = btnGrad; ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.roundRect(inGameRestartBtn.x, inGameRestartBtn.y, inGameRestartBtn.w, inGameRestartBtn.h, 8); ctx.fill(); ctx.shadowBlur = 0;
        ctx.fillStyle = "white"; ctx.font = "bold 18px 'Poppins', sans-serif"; ctx.fillText("Restart Game", canvas.width / 2, inGameRestartBtn.y + 26); 
        
        ctx.textAlign = "left"; 
    }
    ctx.restore();
}

function gameLoop() { update(); draw(); requestAnimationFrame(gameLoop); }
gameLoop();

// --- MOBILE TOUCH CONTROLS ---

// Detect when the user touches the screen
canvas.addEventListener("touchstart", (e) => {
    e.preventDefault(); // Prevent screen scrolling while touching the canvas
    
    // Get the touch position relative to the canvas
    const rect = canvas.getBoundingClientRect();
    const touchX = e.touches[0].clientX - rect.left;

    // If touch is on the left half of the canvas, move left. Otherwise, move right.
    if (touchX < canvas.width / 2) {
        player.dx = -player.speed; 
    } else {
        player.dx = player.speed;  
    }
}, { passive: false });

// Stop moving when the user lifts their finger
canvas.addEventListener("touchend", (e) => {
    e.preventDefault();
    player.dx = 0; 
}, { passive: false });

// Also stop moving if the finger slides off the canvas
canvas.addEventListener("touchcancel", (e) => {
    e.preventDefault();
    player.dx = 0;
}, { passive: false });