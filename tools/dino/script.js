import { $ } from '../../src/shared/js/dom.js';
import { getString, setString } from '../../src/shared/js/storage.js';

const HIGHSCORE_KEY = 'cyberDinoHighscore';

const canvas = $('#gameCanvas');
const ctx = canvas.getContext('2d');
const overlay = $('#overlay');
const overlayTitle = $('#overlayTitle');
const overlayDesc = $('#overlayDesc');
const startBtn = $('#startBtn');
const aiBtn = $('#aiBtn');
const godBtn = $('#godBtn');
const aiStatus = $('#aiStatus');
const godStatus = $('#godStatus');
const scoreEl = $('#score');
const highscoreEl = $('#highscore');

let isPlaying = false;
let autopilot = false;
let immortal = false;
let score = 0;
let highscore = Number(getString(HIGHSCORE_KEY, '0')) || 0;
highscoreEl.textContent = String(highscore);

let animationId = null;
let gameSpeed = 5.5;
let frameCount = 0;
let obstacles = [];

const dino = {
  x: 50,
  y: 148,
  width: 28,
  height: 38,
  velocityY: 0,
  gravity: 0.92,
  jumpStrength: -12.5,
  isJumping: false,

  draw() {
    ctx.shadowBlur = 18;
    ctx.shadowColor = '#ff007f';
    ctx.fillStyle = '#ff007f';

    // Body
    ctx.fillRect(this.x + 4, this.y + 6, 20, 22);
    // Head
    ctx.fillRect(this.x + 18, this.y + 4, 12, 14);
    // Legs
    ctx.fillRect(this.x + 8, this.y + 26, 6, 10);
    ctx.fillRect(this.x + 16, this.y + 26, 6, 10);

    // Spikes
    ctx.fillStyle = '#00f0ff';
    ctx.fillRect(this.x + 6, this.y + 8, 4, 6);
    ctx.fillRect(this.x + 12, this.y + 6, 4, 6);

    // Eye
    ctx.fillStyle = '#0d0714';
    ctx.fillRect(this.x + 24, this.y + 9, 5, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(this.x + 25, this.y + 10, 2, 2);

    ctx.shadowBlur = 0;
  },

  jump() {
    if (!this.isJumping) {
      this.velocityY = this.jumpStrength;
      this.isJumping = true;
    }
  },

  update() {
    this.y += this.velocityY;
    this.velocityY += this.gravity;
    if (this.y >= 148) {
      this.y = 148;
      this.velocityY = 0;
      this.isJumping = false;
    }
  },
};

class Obstacle {
  constructor() {
    this.type = Math.random();
    this.x = canvas.width + 20;
    this.color = '#00f0ff';
    this.isDouble = false;
    this.isFlying = false;
    this.wave = 0;

    if (this.type < 0.4) {
      this.width = 18;
      this.height = 32;
      this.y = 168 - this.height;
    } else if (this.type < 0.65) {
      this.width = 42;
      this.height = 32;
      this.y = 168 - this.height;
      this.isDouble = true;
    } else {
      this.width = 28;
      this.height = 16;
      this.y = Math.random() > 0.5 ? 95 : 125;
      this.color = '#ffff00';
      this.isFlying = true;
    }
  }

  update() {
    this.x -= gameSpeed;
    if (this.isFlying) this.wave += 0.12;
  }

  draw() {
    ctx.shadowBlur = 12;
    ctx.shadowColor = this.color;
    ctx.fillStyle = this.color;

    if (this.isFlying) {
      const flyY = this.y + Math.sin(this.wave) * 4;
      ctx.beginPath();
      ctx.moveTo(this.x, flyY + 8);
      ctx.lineTo(this.x + 8, flyY);
      ctx.lineTo(this.x + 20, flyY + 4);
      ctx.lineTo(this.x + this.width, flyY + 10);
      ctx.lineTo(this.x + 18, flyY + 16);
      ctx.lineTo(this.x + 6, flyY + 13);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(this.x, this.y, this.width, this.height);
      ctx.fillRect(this.x + 5, this.y - 8, 8, 12);
      if (this.isDouble) {
        ctx.fillRect(this.x + 22, this.y, 16, this.height);
        ctx.fillRect(this.x + 26, this.y - 8, 8, 12);
      }
    }

    ctx.shadowBlur = 0;
  }
}

function startGame() {
  isPlaying = true;
  score = 0;
  frameCount = 0;
  gameSpeed = 5.8;
  obstacles = [];
  dino.y = 148;
  dino.velocityY = 0;
  dino.isJumping = false;
  overlay.classList.add('hidden');
  scoreEl.textContent = '0';
  window.cancelAnimationFrame(animationId);
  gameLoop();
}

function gameOver() {
  if (immortal) return;
  isPlaying = false;
  window.cancelAnimationFrame(animationId);

  if (score > highscore) {
    highscore = score;
    setString(HIGHSCORE_KEY, String(highscore));
    highscoreEl.textContent = String(highscore);
  }

  overlayTitle.textContent = 'GAME OVER';
  overlayDesc.textContent = `Final Score: ${score}`;
  startBtn.textContent = 'RESTART';
  overlay.classList.remove('hidden');
}

function gameLoop() {
  if (!isPlaying) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  frameCount++;

  // Background grid
  ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }

  // Ground
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 170);
  ctx.lineTo(canvas.width, 170);
  ctx.stroke();

  dino.update();
  dino.draw();

  // Spawn obstacles
  if (frameCount % Math.max(45, 78 - Math.floor(gameSpeed * 2.2)) === 0) {
    obstacles.push(new Obstacle());
    if (gameSpeed < 15) gameSpeed += 0.13;
  }

  // Autopilot
  if (autopilot) {
    const next = obstacles.find((o) => o.x + o.width > dino.x);
    if (next) {
      const dist = next.x - dino.x;
      if (next.isFlying && next.y > 110) {
        if (dist > 0 && dist < gameSpeed * 15) dino.jump();
      } else if (!next.isFlying) {
        if (dist > 0 && dist < gameSpeed * 14.5) dino.jump();
      }
    }
  }

  // Update & draw obstacles
  for (let i = obstacles.length - 1; i >= 0; i--) {
    const obs = obstacles[i];
    obs.update();
    obs.draw();

    if (
      !immortal &&
      dino.x < obs.x + obs.width &&
      dino.x + dino.width > obs.x &&
      dino.y < obs.y + obs.height &&
      dino.y + dino.height > obs.y
    ) {
      gameOver();
      return;
    }

    if (obs.x + obs.width < 0) {
      obstacles.splice(i, 1);
      score++;
      scoreEl.textContent = String(score);
    }
  }

  animationId = window.requestAnimationFrame(gameLoop);
}

function triggerJump() {
  if (isPlaying && !autopilot) {
    dino.jump();
  } else if (!isPlaying) {
    startGame();
  }
}

window.addEventListener('keydown', (event) => {
  if (event.key === ' ' || event.key === 'ArrowUp') {
    event.preventDefault();
    triggerJump();
  }
});

canvas.addEventListener('click', triggerJump);
startBtn.addEventListener('click', (event) => {
  event.stopPropagation();
  startGame();
});

aiBtn.addEventListener('click', (event) => {
  event.stopPropagation();
  autopilot = !autopilot;
  aiStatus.hidden = !autopilot;
  aiBtn.style.color = autopilot ? '#39ff14' : 'rgba(255,255,255,0.04)';
  if (autopilot && !isPlaying) startGame();
});

godBtn.addEventListener('click', (event) => {
  event.stopPropagation();
  immortal = !immortal;
  godStatus.hidden = !immortal;
  godBtn.style.color = immortal ? '#ff00ff' : 'rgba(255,255,255,0.04)';
});

dino.draw();
