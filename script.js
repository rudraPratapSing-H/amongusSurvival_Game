const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
let score = 0;
// --- Swipe Controls for Mobile ---
let touchStartX = null;
let touchStartY = null;

let tasksCompleted = 0;
let ventsSealed = 0;
let startTime = Date.now();
let timerInterval = null;


const tileMap = [
  "XXXXXXXXXXXXXXXXXXXXXXXXX",
  "X   T       X     T     X",
  "X XXXXXXXX XXX XXXXXXX XX",
  "X V     X   X       X   X",
  "X   XXX X XXXXXXX X XXX X",
  "X X   X X   V   X X   X X",
  "X X X X XXXXXXX X XXX X X",
  "X X X   X     X     X X X",
  "X XXXXX X XXX X XXXXX X X",
  "X   V   X X I X X   V   X",
  "XXXXXXX X XXX X XXXXXXX X",
  "X       X     X       P X",
  "X XXXXXXX XXX XXXXXXX XXX",
  "X   T     X V X     T   X",
  "XXXXXXXXXXXXXXXXXXXXXXXXX",
];
function canMoveTo(x, y) {
  if (y < 0 || y >= tileMap.length || x < 0 || x >= tileMap[0].length)
    return false;
  const tile = tileMap[y][x];
  return tile !== "X"; // 'X' means wall
}

let tileSize = 32;
const moveDuration = 150; // milliseconds
let isMoving = false;
let isImpostorMoving = false;

let player = {
  x: 6, // tile position
  y: 6,
  screenX: 6 * tileSize,
  screenY: 6 * tileSize,
};
let impostor = {
  x: 7, // tile position
  y: 7,
  screenX: 7 * tileSize,
  screenY: 7 * tileSize,
};

const rows = tileMap.length;
const cols = tileMap[0].length;
canvas.width = cols * tileSize;
canvas.height = rows * tileSize;

//for making look good in mobile.
function resizeCanvas() {
  // Use 95vw/vh to leave a little margin
  const size = Math.min(window.innerWidth, window.innerHeight) * 0.95;
  canvas.width = size;
  canvas.height = size;
  tileSize = Math.floor(size / cols);
  drawGrid();
}
window.addEventListener('resize', resizeCanvas);

resizeCanvas();
// Function for time.
function updateTimer() {
  const elapsed = Math.floor((Date.now() - startTime) / 1000);
  document.getElementById("timer").textContent = `Time: ${elapsed}s`;
}
timerInterval = setInterval(updateTimer, 1000);
updateTimer();

let gameOver = false;

// Find initial player position
for (let y = 0; y < rows; y++) {
  for (let x = 0; x < cols; x++) {
    if (tileMap[y][x] === "P") {
      player.x = x;
      player.y = y;
      // Replace P with floor so it doesn't interfere with movement
      tileMap[y] =
        tileMap[y].substring(0, x) + " " + tileMap[y].substring(x + 1);
    }
  }
}
// Find initial imposter positon
for (let y = 0; y < rows; y++) {
  for (let x = 0; x < cols; x++) {
    if (tileMap[y][x] === "I") {
      impostor.x = x;
      impostor.y = y;
      // Replace I with floor so it doesn't interfere with movement
      tileMap[y] =
        tileMap[y].substring(0, x) + " " + tileMap[y].substring(x + 1);
    }
  }
}
//imposter logic
function distance(a, b) {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
}
// for finding all the tasks
function findAllTasks() {
  const tasks = [];
  for (let y = 0; y < tileMap.length; y++) {
    for (let x = 0; x < tileMap[y].length; x++) {
      if (tileMap[y][x] === "T") {
        tasks.push({ x, y });
      }
    }
  }
  return tasks;
}

function bfs(start, goal) {
  const visited = new Set();
  const queue = [{ x: start.x, y: start.y, path: [] }];
  const key = (x, y) => `${x},${y}`;

  while (queue.length > 0) {
    const { x, y, path } = queue.shift();
    if (x === goal.x && y === goal.y) return path;

    const directions = [
      { dx: 0, dy: -1 },
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
    ];

    for (const { dx, dy } of directions) {
      const nx = x + dx;
      const ny = y + dy;
      if (isWalkable(nx, ny) && !visited.has(key(nx, ny))) {
        visited.add(key(nx, ny));
        queue.push({ x: nx, y: ny, path: [...path, { x: nx, y: ny }] });
      }
    }
  }
  return null; // No path found
}

function findAllVents() {
  const vents = [];
  for (let y = 0; y < tileMap.length; y++) {
    for (let x = 0; x < tileMap[0].length; x++) {
      if (tileMap[y][x] === "V") {
        vents.push({ x, y });
      }
    }
  }
  return vents;
}
function animateImpostorMove(x, y) {
  isImpostorMoving = true;

  const startX = impostor.screenX;
  const startY = impostor.screenY;
  const endX = x * tileSize;
  const endY = y * tileSize;
  const startTime = performance.now();

  // Remove task if reached
  if (tileMap[y][x] === "T") {
    tileMap[y] = tileMap[y].substring(0, x) + " " + tileMap[y].substring(x + 1);
  }

  // Update tile position
  impostor.x = x;
  impostor.y = y;
  // console.log(impostor.x, impostor.y ," , ", player.x, player.y);
  if ((impostor.x === player.x || impostor.x === player.x + 1  ) && (impostor.y === player.y || impostor.y === player.y + 1)){
    console.log("Impostor collided with player! Disappearing...");
    alert(
      "Game won! You caught the impostor!"
    );
    gameOver= true;
    clearInterval(timerInterval); 
    impostor = null; // or set a flag like impostor.isVisible = false
  }

  function animate(time) {
    let t = (time - startTime) / moveDuration;
    if (t > 1) t = 1;

    impostor.screenX = startX + (endX - startX) * t;
    impostor.screenY = startY + (endY - startY) * t;

    drawGrid();

    if (t < 1) {
      requestAnimationFrame(animate);
    } else {
      impostor.screenX = endX;
      impostor.screenY = endY;
      isImpostorMoving = false;

      // ✅ ADD THIS: Teleport to a different vent if standing on one
      const vents = findAllVents();
      const currentVent = vents.find(
        (v) => v.x === impostor.x && v.y === impostor.y
      );
      const tasks = findAllTasks();
      if (currentVent && tasks.length === 0) {
        gameOver = true;
        clearInterval(timerInterval);
        alert("Game Over! The impostor escaped through the vent.");
        return;
      }
      if (currentVent) {
        const otherVents = vents.filter(
          (v) => !(v.x === impostor.x && v.y === impostor.y)
        );
        if (otherVents.length > 0) {
          const randomVent =
            otherVents[Math.floor(Math.random() * otherVents.length)];
          impostor.x = randomVent.x;
          impostor.y = randomVent.y;
          impostor.screenX = randomVent.x * tileSize;
          impostor.screenY = randomVent.y * tileSize;
        }
      }
    }
  }

  requestAnimationFrame(animate);
}

function moveImpostorAI() {
  if (isImpostorMoving) return;

  const distToPlayer = distance(impostor, player);
  const vents = findAllVents();
  const tasks = findAllTasks();

  let target = null;

  if (distToPlayer <= 3 || tasks.length === 0) {
    // Sort vents by distance to impostor
    const sortedVents = vents
      .slice()
      .sort((a, b) => distance(impostor, a) - distance(impostor, b));
    const PLAYER_NEAR_THRESHOLD = 3;

    let chosenVentPath = null;

    for (let i = 0; i < sortedVents.length; i++) {
      const vent = sortedVents[i];
      const playerNear = distance(player, vent) <= PLAYER_NEAR_THRESHOLD;
      if (!playerNear || i === sortedVents.length - 1) {
        const path = bfs(impostor, vent);
        if (
          path &&
          path.length > 0 &&
          !(path[0].x === player.x && path[0].y === player.y)
        ) {
          chosenVentPath = path;
          break;
        }
      }
    }

    if (chosenVentPath && chosenVentPath.length > 0) {
      const target = chosenVentPath[0];
      if (canMoveTo(target.x, target.y)) {
        animateImpostorMove(target.x, target.y);
      }
    }
  } else {
    // Chase nearest task
    let shortestPath = null;

    for (const task of tasks) {
      const path = bfs(impostor, task);
      if (
        path &&
        path.length > 0 &&
        !(path[0].x === player.x && path[0].y === player.y)
      ) {
        if (!shortestPath || path.length < shortestPath.length) {
          shortestPath = path;
        }
      }
    }

    if (shortestPath && shortestPath.length > 0) {
      target = shortestPath[0];
    }
  }

  if (target && !(target.x === player.x && target.y === player.y)) {
    animateImpostorMove(target.x, target.y);
  }
}

function drawGrid() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const tile = tileMap[row][col];
      const x = col * tileSize;
      const y = row * tileSize;

      switch (tile) {
        case "X": // wall
          ctx.fillStyle = "#444";
          break;
        case "V": // vent
          ctx.fillStyle = "#555";
          break;
        case "T": // task
          ctx.fillStyle = "#2c2c2c";
          break;

        default: // floor
          ctx.fillStyle = "#1e1e1e";
      }

      ctx.fillRect(x, y, tileSize, tileSize);

      if (tile === "V") {
        ctx.fillStyle = "#0ff";
        ctx.fillText("V", x + 15, y + 25);
      }

      if (tile === "T") {
        ctx.fillStyle = "#0f0";
        ctx.fillText("T", x + 15, y + 25);
      }
    }
  }

  // Draw player
  const px = player.x * tileSize;
  const py = player.y * tileSize;
  ctx.fillStyle = "blue";
  ctx.beginPath();
  ctx.arc(
    player.screenX + tileSize / 2,
    player.screenY + tileSize / 2,
    tileSize / 2 - 2,
    0,
    Math.PI * 2
  );
  ctx.fill();
  const ix = impostor.x * tileSize;
  const iy = impostor.y * tileSize;
  ctx.fillStyle = "red";
  ctx.beginPath();
  if (impostor) {
    ctx.arc(
      impostor.screenX + tileSize / 2,
      impostor.screenY + tileSize / 2,
      tileSize / 2 - 2,
      0,
      Math.PI * 2
    );
  }
  ctx.fill();
}

function checkCollision() {
  const currentTile = tileMap[player.y][player.x];

  if (currentTile === "T") {
    tasksCompleted++;
    document.getElementById("tasksCounter").textContent = `Tasks Completed: ${tasksCompleted}`;
    const row = tileMap[player.y].split("");
    row[player.x] = " ";
    tileMap[player.y] = row.join("");
    console.log("Task completed! Score:", score);
  }

  // 🆕 Handle vent disappearance
  // if (currentTile === "V") {
  //   ventsSealed++;
  //   document.getElementById("ventsCounter").textContent = `Vents Sealed: ${ventsSealed}`;
  //   const row = tileMap[player.y].split("");
  //   row[player.x] = " ";
  //   tileMap[player.y] = row.join("");
  //   console.log("Vent removed at:", player.x, player.y);
  // }
}

function isWalkable(x, y) {
  if (x < 0 || x >= cols || y < 0 || y >= rows) return false;
  return tileMap[y][x] !== "X"; // can't walk on wall
}

function movePlayer(dx, dy) {
  if (isMoving) return;

  const newX = player.x + dx;
  const newY = player.y + dy;

  if (!isWalkable(newX, newY)) return;

  isMoving = true;
  player.x = newX;
  player.y = newY;

  const startX = player.screenX;
  const startY = player.screenY;
  const endX = newX * tileSize;
  const endY = newY * tileSize;

  const startTime = performance.now();

  function animate(time) {
    let t = (time - startTime) / moveDuration;
    if (t > 1) t = 1;

    player.screenX = startX + (endX - startX) * t;
    player.screenY = startY + (endY - startY) * t;

    checkCollision();
    drawGrid(); // clear and redraw everything

    if (t < 1) {
      requestAnimationFrame(animate);
    } else {
      player.screenX = endX;
      player.screenY = endY;
      isMoving = false;
    }
  }

  requestAnimationFrame(animate);
}

document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowUp" || e.key === "w") movePlayer(0, -1);
  else if (e.key === "ArrowDown" || e.key === "s") movePlayer(0, 1);
  else if (e.key === "ArrowLeft" || e.key === "a") movePlayer(-1, 0);
  else if (e.key === "ArrowRight" || e.key === "d") movePlayer(1, 0);
});

setInterval(moveImpostorAI, 400); // Move every 400ms

const vents = findAllVents();
const currentVent = vents.find((v) => v.x === impostor.x && v.y === impostor.y);

if (currentVent) {
  const otherVents = vents.filter(
    (v) => !(v.x === player.x && v.y === player.y)
  );
  if (otherVents.length > 0) {
    const randomVent =
      otherVents[Math.floor(Math.random() * otherVents.length)];
    player.x = randomVent.x;
    player.y = randomVent.y;
    draw(); // Redraw board with new player position
  }
}

canvas.addEventListener(
  "touchstart",
  function (e) {
    if (e.touches.length === 1) {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }
  },
  { passive: false }
);

canvas.addEventListener(
  "touchend",
  function (e) {
    if (touchStartX === null || touchStartY === null) return;

    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartX;
    const dy = touch.clientY - touchStartY;

    // Minimum swipe distance
    const minDist = 30;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > minDist) {
      // Horizontal swipe
      if (dx > 0) movePlayer(1, 0); // Right
      else movePlayer(-1, 0); // Left
    } else if (Math.abs(dy) > minDist) {
      // Vertical swipe
      if (dy > 0) movePlayer(0, 1); // Down
      else movePlayer(0, -1); // Up
    }

    touchStartX = null;
    touchStartY = null;
  },
  { passive: false }
);

canvas.addEventListener('touchmove', function(e) {
  e.preventDefault();
}, { passive: false });

drawGrid();
