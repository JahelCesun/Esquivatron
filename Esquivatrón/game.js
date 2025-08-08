const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// --- CONFIGURACIÓN DE MODO ---
const params = new URLSearchParams(window.location.search);
const mode = params.get("mode") || "easy";

// --- ENTIDADES ---
const player = {
  x: 100,
  y: canvas.height / 2 - 25,
  width: 50,
  height: 50,
  color: "cyan",
  speed: 4,
  lives: 3,
  invincible: false
};

const enemies = [];
const coins = [];
let keys = {};
let gameOver = false;
let heart = null;
let icePower = null;
let isFrozen = false;
let freezeOverlayOpacity = 0;
let score = 0;
let startTime = Date.now();
let originalCoinInterval = 4000;
let coinIntervalId;
let enemySpawnIntervalId;

// --- SPAWNERS ---
function spawnEnemy() {
  if (mode === "easy") {
    const y = Math.random() * (canvas.height - 35);
    enemies.push({
      x: canvas.width + Math.random() * 200,
      y: y,
      width: 35,
      height: 35,
      color: "red",
      speed: 2
    });
  } else {
    const centerY = Math.random() * canvas.height;
    const isTop = centerY < canvas.height / 2;
    const radius = 30 + Math.random() * 45;
    const angle = 0;

    enemies.push({
      baseX: canvas.width + Math.random() * 200,
      baseY: centerY,
      x: 0,
      y: 0,
      width: 35,
      height: 35,
      radius,
      angle,
      angularSpeed: 0.05 + Math.random() * 0.035,
      direction: isTop ? 1 : -1,
      color: "red",
      speed: 1.5 + Math.random()
    });
  }
}
enemySpawnIntervalId = setInterval(spawnEnemy, 330);

function spawnCoin() {
  const size = 30;
  const x = Math.random() * (canvas.width - size);
  const y = Math.random() * (canvas.height - size);
  coins.push({
    x,
    y,
    originalSize: size,
    size: size,
    shrinkStart: Date.now() + 3000,
    createdAt: Date.now()
  });
}
function startCoinSpawner(interval = originalCoinInterval) {
  if (coinIntervalId) clearInterval(coinIntervalId);
  coinIntervalId = setInterval(spawnCoin, interval);
}
startCoinSpawner();

function spawnHeart() {
  const size = 25;
  const x = Math.random() * (canvas.width - size);
  const y = Math.random() * (canvas.height - size);
  heart = {
    x,
    y,
    originalSize: size,
    size: size,
    shrinkStart: Date.now() + 2000,
    createdAt: Date.now()
  };
}
setInterval(spawnHeart, 10000);

function spawnIcePower() {
  const size = 28;
  const x = Math.random() * (canvas.width - size);
  const y = Math.random() * (canvas.height - size);
  icePower = {
    x,
    y,
    originalSize: size,
    size: size,
    shrinkStart: Date.now() + 2000,
    createdAt: Date.now()
  };
  setTimeout(() => {
    if (icePower) icePower = null;
  }, 7000);
}
setInterval(spawnIcePower, 30000);

// --- INPUT ---
document.addEventListener("keydown", (e) => keys[e.key] = true);
document.addEventListener("keyup", (e) => keys[e.key] = false);

// --- LÓGICA ---
function update() {
  if (gameOver) return;

  // Movimiento jugador
  if (keys["w"]) player.y -= player.speed;
  if (keys["s"]) player.y += player.speed;
  if (keys["a"]) player.x -= player.speed;
  if (keys["d"]) player.x += player.speed;
  player.x = Math.max(0, Math.min(canvas.width - player.width, player.x));
  player.y = Math.max(0, Math.min(canvas.height - player.height, player.y));

  // Movimiento enemigos
  enemies.forEach((enemy) => {
    if (mode === "easy") {
      enemy.x -= enemy.speed;
    } else {
      if (!isFrozen) {
        enemy.angle += enemy.angularSpeed;
        enemy.baseX -= enemy.speed;
      }
      enemy.x = enemy.baseX + Math.cos(enemy.angle) * enemy.radius;
      enemy.y = enemy.baseY + Math.sin(enemy.angle) * enemy.radius * enemy.direction;
    }
  });

  // Colisión enemigo
  enemies.forEach((e) => {
    if (
      e.x < player.x + player.width &&
      e.x + e.width > player.x &&
      e.y < player.y + player.height &&
      e.y + e.height > player.y
    ) {
      if (!player.invincible) {
        player.lives -= 1;
        player.invincible = true;
        setTimeout(() => player.invincible = false, 1000);
      }
    }
  });

  // Monedas
  coins.forEach((coin, i) => {
    const now = Date.now();
    if (now >= coin.shrinkStart) {
      const shrinkProgress = (now - coin.shrinkStart) / 2000;
      coin.size = coin.originalSize * (1 - shrinkProgress);
      if (coin.size <= 0) {
        coins.splice(i, 1);
        return;
      }
    }
    if (
      player.x < coin.x + coin.size &&
      player.x + player.width > coin.x &&
      player.y < coin.y + coin.size &&
      player.y + player.height > coin.y
    ) {
      score += 10;
      coins.splice(i, 1);
      document.getElementById("score").textContent = "⭐ Puntaje: " + score;
    }
  });

  // Corazones
  if (heart) {
    const now = Date.now();
    if (now >= heart.shrinkStart) {
      const shrinkProgress = (now - heart.shrinkStart) / 2000;
      heart.size = heart.originalSize * (1 - shrinkProgress);
      if (heart.size <= 0) heart = null;
    }
    if (
      player.x < heart.x + heart.size &&
      player.x + player.width > heart.x &&
      player.y < heart.y + heart.size &&
      player.y + player.height > heart.y
    ) {
      if (player.lives < 5) {
        player.lives += 1;
        score += 5;
      } else {
        score += 50;
      }
      heart = null;
      document.getElementById("score").textContent = "⭐ Puntaje: " + score;
    }
  }

  // Poder de hielo
  if (icePower) {
    const now = Date.now();
    if (now >= icePower.shrinkStart) {
      const shrinkProgress = (now - icePower.shrinkStart) / 2000;
      icePower.size = icePower.originalSize * (1 - shrinkProgress);
      if (icePower.size <= 0) icePower = null;
    }
    if (
      player.x < icePower.x + icePower.size &&
      player.x + player.width > icePower.x &&
      player.y < icePower.y + icePower.size &&
      player.y + player.height > icePower.y
    ) {
      icePower = null;
      isFrozen = true;
      freezeOverlayOpacity = 0.35;
      enemies.forEach(e => {
        e.frozenSpeed = e.speed;
        e.speed = 0;
      });
      clearInterval(enemySpawnIntervalId);
      startCoinSpawner(1333);

      const fadeInterval = setInterval(() => {
        freezeOverlayOpacity -= 0.40 / (5000 / 60);
        if (freezeOverlayOpacity <= 0) {
          freezeOverlayOpacity = 0;
          clearInterval(fadeInterval);
        }
      }, 4100 / 60);

      setTimeout(() => {
        isFrozen = false;
        enemies.forEach(e => e.speed = e.frozenSpeed || 1.5);
        enemySpawnIntervalId = setInterval(spawnEnemy, 330);
        startCoinSpawner(originalCoinInterval);
      }, 5000);
    }
  }

  // Tiempo
  const elapsed = Math.floor((Date.now() - startTime) / 1000);
  document.getElementById("timer").textContent = "⏱️ Tiempo: " + elapsed + "s";

  // Vidas y game over
  if (player.lives <= 0) {
    endGame();
  }
  document.getElementById("lives").textContent = "❤️".repeat(player.lives);
}

function endGame() {
  gameOver = true;
  document.getElementById("restartButton").style.display = "block";

  let menuBtn = document.getElementById("menuButton");
  if (!menuBtn) {
    menuBtn = document.createElement("button");
    menuBtn.id = "menuButton";
    menuBtn.textContent = "Volver al menú";
    menuBtn.onclick = () => {
      window.location.href = "index.html";
    };
    document.querySelector(".game-wrapper").appendChild(menuBtn);
  }
  menuBtn.style.display = "block";

  const key = mode === "easy" ? "scores_easy" : "scores_hard";
  let scores = JSON.parse(localStorage.getItem(key) || "[]");
  scores.push(score);
  scores.sort((a, b) => b - a);
  scores = scores.slice(0, 3);
  localStorage.setItem(key, JSON.stringify(scores));

  if (mode === "easy" && score >= 100) {
    localStorage.setItem("hardUnlocked", "true");
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = player.color;
  ctx.fillRect(player.x, player.y, player.width, player.height);

  enemies.forEach((e) => {
    ctx.fillStyle = e.color;
    ctx.fillRect(e.x, e.y, e.width, e.height);
  });

  coins.forEach((coin) => {
    ctx.fillStyle = "yellow";
    ctx.beginPath();
    ctx.arc(coin.x + coin.size / 2, coin.y + coin.size / 2, coin.size / 2, 0, Math.PI * 2);
    ctx.fill();
  });

  if (heart) {
    ctx.fillStyle = "limegreen";
    ctx.beginPath();
    ctx.arc(heart.x + heart.size / 2, heart.y + heart.size / 2, heart.size / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (icePower) {
    ctx.fillStyle = "lightblue";
    ctx.beginPath();
    ctx.arc(icePower.x + icePower.size / 2, icePower.y + icePower.size / 2, icePower.size / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  if (freezeOverlayOpacity > 0) {
    ctx.fillStyle = `rgba(173, 216, 230, ${freezeOverlayOpacity})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

function restartGame() {
  player.lives = 3;
  player.x = 100;
  player.y = canvas.height / 2 - 25;
  enemies.length = 0;
  coins.length = 0;
  heart = null;
  icePower = null;
  score = 0;
  startTime = Date.now();
  gameOver = false;
  isFrozen = false;
  freezeOverlayOpacity = 0;
  startCoinSpawner(originalCoinInterval);
  clearInterval(enemySpawnIntervalId);
  enemySpawnIntervalId = setInterval(spawnEnemy, 330);
  document.getElementById("restartButton").style.display = "none";
  const menuBtn = document.getElementById("menuButton");
  if (menuBtn) menuBtn.style.display = "none";
  document.getElementById("lives").textContent = "❤️❤️❤️";
  document.getElementById("score").textContent = "⭐ Puntaje: 0";
  document.getElementById("timer").textContent = "⏱️ Tiempo: 0s";
}

loop();

function goToMenu() {
  window.location.href = "index.html";
}
