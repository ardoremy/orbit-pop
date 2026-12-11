"use strict";

const field = document.querySelector("#field");
const ctx = field.getContext("2d");
const overlay = document.querySelector("#overlay");
const play = document.querySelector("#play");
const scoreLabel = document.querySelector("#score");
const bestLabel = document.querySelector("#best");
const livesLabel = document.querySelector("#lives");
const { width, height } = field;
const shipY = height - 40;
const colors = ["#ff799f", "#ffae6c", "#b698ff"];
const stars = Array.from({ length: 95 }, () => ({
  x: Math.random() * width,
  y: Math.random() * height,
  size: 1 + Math.random() * 2,
}));
const keys = new Set();
const movementKeys = ["ArrowLeft", "ArrowRight", "KeyA", "KeyD", "Space"];
let best = 0;
try { best = Number(localStorage.getItem("orbit-pop-best")) || 0; } catch {}
bestLabel.textContent = best;

let game;
let pointer = null;
let previousTime = 0;

function start() {
  game = {
    x: width / 2, score: 0, lives: 3, age: 0, spawnIn: 0.3, cooldown: 0,
    running: true, rocks: [], shots: [], sparks: [],
  };
  pointer = null;
  keys.clear();
  scoreLabel.textContent = "0";
  livesLabel.textContent = "3";
  overlay.hidden = true;
}

function end() {
  game.running = false;
  pointer = null;
  document.querySelector("#message").textContent = `Game over · ${game.score} points`;
  play.textContent = "Play again";
  overlay.hidden = false;
  play.focus();
}

function spawnRock() {
  const radius = 16 + Math.random() * 13;
  game.rocks.push({
    radius, x: radius + Math.random() * (width - 2 * radius), y: -radius,
    speed: 82 + Math.random() * 45 + Math.min(game.age * 2.8, 160),
    color: colors[Math.floor(Math.random() * colors.length)],
    angle: Math.random() * Math.PI * 2,
  });
}

function pop(rock) {
  game.score += 10;
  scoreLabel.textContent = game.score;
  if (game.score > best) {
    best = game.score;
    bestLabel.textContent = best;
    try { localStorage.setItem("orbit-pop-best", best); } catch {}
  }
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    game.sparks.push({
      x: rock.x, y: rock.y, dx: Math.cos(angle) * 125,
      dy: Math.sin(angle) * 125, life: 0.35, color: rock.color,
    });
  }
}

function update(dt) {
  game.age += dt;
  const right = keys.has("ArrowRight") || keys.has("KeyD");
  const left = keys.has("ArrowLeft") || keys.has("KeyA");
  const target = pointer === null ? game.x + (Number(right) - Number(left)) * 380 * dt : pointer;
  game.x = Math.max(19, Math.min(width - 19, target));
  game.cooldown -= dt;
  if ((keys.has("Space") || pointer !== null) && game.cooldown <= 0) {
    game.shots.push({ x: game.x, y: shipY - 20 });
    game.cooldown = 0.16;
  }
  game.spawnIn -= dt;
  if (game.spawnIn <= 0) {
    spawnRock();
    game.spawnIn = Math.max(0.27, 0.84 - game.age * 0.012);
  }
  for (const rock of game.rocks) {
    rock.y += rock.speed * dt;
    rock.angle += dt;
  }
  game.shots = game.shots.filter(shot => {
    shot.y -= 610 * dt;
    const hit = game.rocks.findIndex(rock =>
      Math.hypot(shot.x - rock.x, shot.y - rock.y) < rock.radius + 3);
    if (hit !== -1) {
      pop(game.rocks.splice(hit, 1)[0]);
      return false;
    }
    return shot.y > -12;
  });
  game.rocks = game.rocks.filter(rock => {
    const hitShip = Math.hypot(rock.x - game.x, rock.y - shipY) < rock.radius + 12;
    if (!hitShip && rock.y - rock.radius <= height) return true;
    game.lives = Math.max(0, game.lives - 1);
    return false;
  });
  livesLabel.textContent = game.lives;
  for (const spark of game.sparks) {
    spark.x += spark.dx * dt;
    spark.y += spark.dy * dt;
    spark.life -= dt;
  }
  game.sparks = game.sparks.filter(spark => spark.life > 0);
  if (game.lives === 0) end();
}

function draw(time) {
  ctx.fillStyle = "#191331";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#8b7dad";
  for (const star of stars) {
    ctx.fillRect(star.x, (star.y + time * star.size / 130) % height, star.size, star.size);
  }
  if (!game) return;
  for (const rock of game.rocks) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = rock.angle + i * Math.PI / 4;
      const radius = rock.radius * (i % 2 ? 0.78 : 1);
      ctx.lineTo(rock.x + Math.cos(angle) * radius, rock.y + Math.sin(angle) * radius);
    }
    ctx.closePath();
    ctx.fillStyle = rock.color;
    ctx.fill();
    ctx.fillStyle = "#28203d";
    ctx.fillRect(rock.x - 6, rock.y - 3, 3, 4);
    ctx.fillRect(rock.x + 3, rock.y - 3, 3, 4);
  }
  ctx.fillStyle = "#f9f875";
  for (const shot of game.shots) ctx.fillRect(shot.x - 2, shot.y - 8, 4, 12);
  for (const spark of game.sparks) {
    ctx.globalAlpha = spark.life / 0.35;
    ctx.fillStyle = spark.color;
    ctx.fillRect(spark.x, spark.y, 4, 4);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#75f9e3";
  ctx.beginPath();
  ctx.moveTo(game.x, shipY - 20);
  ctx.lineTo(game.x + 18, shipY + 13);
  ctx.lineTo(game.x, shipY + 6);
  ctx.lineTo(game.x - 18, shipY + 13);
  ctx.closePath();
  ctx.fill();
}

function frame(time) {
  const dt = Math.min((time - previousTime) / 1000, 0.04);
  previousTime = time;
  if (game?.running) update(dt);
  draw(time);
  requestAnimationFrame(frame);
}

function movePointer(event) {
  const bounds = field.getBoundingClientRect();
  pointer = (event.clientX - bounds.left) * width / bounds.width;
}

play.addEventListener("click", start);
window.addEventListener("keydown", event => {
  if (!game?.running || !movementKeys.includes(event.code)) return;
  event.preventDefault();
  keys.add(event.code);
});
window.addEventListener("keyup", event => keys.delete(event.code));
window.addEventListener("blur", () => {
  keys.clear();
  pointer = null;
});
field.addEventListener("pointerdown", event => {
  if (!game?.running || !event.isPrimary || event.button !== 0) return;
  field.setPointerCapture(event.pointerId);
  movePointer(event);
});
field.addEventListener("pointermove", event => {
  if (event.isPrimary && field.hasPointerCapture(event.pointerId)) movePointer(event);
});
field.addEventListener("lostpointercapture", event => {
  if (event.isPrimary) pointer = null;
});
requestAnimationFrame(frame);
