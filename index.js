const field = document.getElementById("field");
const scoreLeftEl = document.getElementById("score-left");
const scoreRightEl = document.getElementById("score-right");

let players = { left: [], right: [] };
let goalkeepers = { left: null, right: null };
let playerCount = { left: 0, right: 0 };
let ball = null;
let scores = { left: 0, right: 0 };
let currentCustomizingPlayer = null;

// Player selection for passing
let selectedPlayer = null;

// === Player Creation ===
function addPlayer(side) {
  if (players[side].length >= 10) {
    alert(`${side === 'left' ? 'Team A' : 'Team B'} already has 10 players.`);
    return;
  }

  const player = document.createElement("div");
  player.classList.add("player");
  player.dataset.side = side;

  currentCustomizingPlayer = player;
  showCustomizationModal(playerCount[side] + 1);
}

function addGoalkeeper(side) {
  if (goalkeepers[side]) {
    alert(`${side === 'left' ? 'Team A' : 'Team B'} already has a goalkeeper.`);
    return;
  }

  const gk = document.createElement("div");
  gk.classList.add("player", "goalkeeper");
  gk.dataset.side = side;

  currentCustomizingPlayer = gk;
  showCustomizationModal("GK");
}

function showCustomizationModal(defaultNumber) {
  document.getElementById("playerNumberInput").value = defaultNumber;
  document.getElementById("playerNameInput").value = "";
  document.getElementById("playerColorInput").value = "#0011ff";
  document.getElementById("customizationModal").style.display = "block";
}

function confirmCustomization() {
  const name = document.getElementById("playerNameInput").value;
  const number = document.getElementById("playerNumberInput").value;
  const color = document.getElementById("playerColorInput").value;

  if (!currentCustomizingPlayer) return;

  const side = currentCustomizingPlayer.dataset.side;
  const isGK = currentCustomizingPlayer.classList.contains("goalkeeper");

  currentCustomizingPlayer.innerText = number || "P";
  currentCustomizingPlayer.title = name || "Player";
  currentCustomizingPlayer.style.backgroundColor = color;

  const pos = isGK
    ? {
        top: field.clientHeight / 2 - 10,
        left: side === "left" ? 10 : field.clientWidth - 30
      }
    : randomPosition(side);

  setPosition(currentCustomizingPlayer, pos);
  makeDraggable(currentCustomizingPlayer);
  field.appendChild(currentCustomizingPlayer);

  if (isGK) {
    goalkeepers[side] = currentCustomizingPlayer;
  } else {
    players[side].push(currentCustomizingPlayer);
    playerCount[side]++;
  }

  document.getElementById("customizationModal").style.display = "none";
  currentCustomizingPlayer = null;
}

// === Ball ===
function placeBall() {
  if (ball) {
    alert("Ball already placed!");
    return;
  }

  ball = document.createElement("div");
  ball.classList.add("ball");

  setPosition(ball, {
    top: field.clientHeight / 2 - 9,
    left: field.clientWidth / 2 - 9
  });

  makeDraggable(ball, true);
  field.appendChild(ball);
}

// === Utilities ===
function setPosition(el, pos) {
  el.style.top = `${pos.top}px`;
  el.style.left = `${pos.left}px`;
}

function randomPosition(side) {
  const padding = 50;
  const fieldWidth = field.clientWidth;
  const fieldHeight = field.clientHeight;

  const xMin = side === 'left' ? padding : fieldWidth / 2 + padding;
  const xMax = side === 'left' ? fieldWidth / 2 - padding : fieldWidth - padding;

  const top = Math.random() * (fieldHeight - 30);
  const left = Math.random() * (xMax - xMin) + xMin;

  return { top, left };
}

// === Draggable Logic ===
function makeDraggable(el, isBall = false) {
  el.onmousedown = function (e) {
    const shiftX = e.clientX - el.getBoundingClientRect().left;
    const shiftY = e.clientY - el.getBoundingClientRect().top;

    function moveAt(pageX, pageY) {
      const fieldRect = field.getBoundingClientRect();
      let left = pageX - fieldRect.left - shiftX;
      let top = pageY - fieldRect.top - shiftY;

      left = Math.max(0, Math.min(left, field.clientWidth - el.offsetWidth));
      top = Math.max(0, Math.min(top, field.clientHeight - el.offsetHeight));

      el.style.left = left + "px";
      el.style.top = top + "px";
    }

    function onMouseMove(e) {
      moveAt(e.pageX, e.pageY);
    }

    document.addEventListener("mousemove", onMouseMove);

    document.onmouseup = function () {
      document.removeEventListener("mousemove", onMouseMove);
      document.onmouseup = null;

      if (isBall) checkGoal();
    };
  };

  el.ondragstart = () => false;
}

// === Ball by Angle ===
function moveBallByAngle() {
  if (!ball) {
    alert("Place the ball first!");
    return;
  }

  const angle = parseFloat(document.getElementById("angleInput").value);
  const power = parseFloat(document.getElementById("powerInput").value) || 1;
  if (isNaN(angle)) {
    alert("Enter a valid angle.");
    return;
  }

  const distance = 100 * power;
  const radians = angle * (Math.PI / 180);

  const top = parseFloat(ball.style.top) + distance * Math.sin(radians);
  const left = parseFloat(ball.style.left) + distance * Math.cos(radians);

  const boundedTop = Math.max(0, Math.min(top, field.clientHeight - ball.offsetHeight));
  const boundedLeft = Math.max(0, Math.min(left, field.clientWidth - ball.offsetWidth));

  setPosition(ball, { top: boundedTop, left: boundedLeft });
  checkGoal();
}

// === Goal Detection ===
function checkGoal() {
  const ballRect = ball.getBoundingClientRect();
  const leftGoal = document.querySelector(".goal.left").getBoundingClientRect();
  const rightGoal = document.querySelector(".goal.right").getBoundingClientRect();

  if (
    ballRect.left < leftGoal.right &&
    ballRect.top + ballRect.height > leftGoal.top &&
    ballRect.bottom - ballRect.height < leftGoal.bottom
  ) {
    scores.right++;
    updateScore();
    resetBall();
    alert("Goal for Team B!");
  } else if (
    ballRect.right > rightGoal.left &&
    ballRect.top + ballRect.height > rightGoal.top &&
    ballRect.bottom - ballRect.height < rightGoal.bottom
  ) {
    scores.left++;
    updateScore();
    resetBall();
    alert("Goal for Team A!");
  }
}

function updateScore() {
  scoreLeftEl.textContent = scores.left;
  scoreRightEl.textContent = scores.right;
}

function resetBall() {
  setPosition(ball, {
    top: field.clientHeight / 2 - 9,
    left: field.clientWidth / 2 - 9
  });
}

// === Passing System ===
field.addEventListener("click", (e) => {
  const target = e.target;
  if (!ball || !target.classList.contains("player")) return;

  if (!selectedPlayer) {
    selectedPlayer = target;
    selectedPlayer.style.outline = "2px solid yellow";
  } else if (selectedPlayer !== target) {
    selectedPlayer.style.outline = "none";
    passBallToPlayer(target);
    selectedPlayer = null;
  }
});

function passBallToPlayer(player) {
  const top = parseFloat(player.style.top) + player.offsetHeight / 2 - ball.offsetHeight / 2;
  const left = parseFloat(player.style.left) + player.offsetWidth / 2 - ball.offsetWidth / 2;

  animateBallTo({ top, left }, checkGoal);
}

function animateBallTo(target, callback) {
  const duration = 500;
  const steps = 30;
  const delay = duration / steps;

  const startTop = parseFloat(ball.style.top);
  const startLeft = parseFloat(ball.style.left);

  const dTop = (target.top - startTop) / steps;
  const dLeft = (target.left - startLeft) / steps;

  let current = 0;

  function animate() {
    if (current >= steps) {
      setPosition(ball, target);
      callback && callback();
      return;
    }

    const newTop = parseFloat(ball.style.top) + dTop;
    const newLeft = parseFloat(ball.style.left) + dLeft;

    setPosition(ball, { top: newTop, left: newLeft });
    current++;
    requestAnimationFrame(animate);
  }

  animate();
}
