const WIN_LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

const cells = Array.from(document.querySelectorAll(".cell"));
const boardEl = document.getElementById("board");
const boardStageEl = document.getElementById("board-stage");
const particlesEl = document.getElementById("particles");
const bgSparksEl = document.getElementById("bg-sparks");
const statusEl = document.getElementById("status");
const tauntEl = document.getElementById("ai-taunt");
const commsPanelEl = document.getElementById("comms-panel");
const avatarEl = document.getElementById("ai-avatar");
const speakerEl = document.getElementById("dialogue-speaker");
const modeTagEl = document.getElementById("mode-tag");
const difficultyEl = document.getElementById("difficulty");
const modeButtons = Array.from(document.querySelectorAll(".seg-btn"));
const newRoundBtn = document.getElementById("new-round");
const resetScoresBtn = document.getElementById("reset-scores");
const scoreXEl = document.getElementById("score-x");
const scoreOEl = document.getElementById("score-o");
const scoreDrawEl = document.getElementById("score-draw");
const cardXEl = document.getElementById("card-x");
const cardOEl = document.getElementById("card-o");
const oLabelEl = document.getElementById("o-label");

const LINES = {
  greetAi: [
    "Show me what you've got, human.",
    "Try not to embarrass yourself.",
    "A 3×3 grid. Surely you can handle this.",
  ],
  greetPvp: "Local 2-Player match. I'll just judge silently.",
  playerThreat: [
    "Oh, you think you're clever. Blocked.",
    "Nice try. Did you really think I'd miss that?",
    "Predictable. Try a little harder.",
  ],
  aiStrong: [
    "Optimal move locked. Your turn.",
    "Calculating 14,000,605 outcomes...",
    "That was... a choice. My turn.",
    "Watch closely. This is how it's done.",
  ],
  aiMistakeMock: [
    "Bold move. Questionable, but bold.",
    "Did you learn strategy from a toaster?",
    "Interesting... if your goal is losing.",
  ],
  aiWin: [
    "Checkmate. Oh wait, wrong game. Still won.",
    "Clean victory. Better luck next century.",
    "Flawless execution. Obviously.",
  ],
  playerWin: [
    "Wait... how did you— okay, well played.",
    "Enjoy it while it lasts. I was going easy.",
    "Impossible! My circuits must have sneezed.",
  ],
  normalDraw: [
    "A draw. Respectable, I suppose.",
    "Stalemate. Neither of us budged.",
    "Deadlock. Care for a rematch?",
  ],
  prankReveal: [
    "A draw? Cute. Check the 10th box. GG EZ.",
    "You thought you tied? I just invented Column 4.",
    "Rulebook check: nowhere does it ban DLC boxes.",
    "3×3 is merely a suggestion. Victory is mine.",
  ],
};

const PRANK_BADGES = ["100% LEGAL", "DLC BOX", "VIP SLOT", "PATCH 2.0", "NO RULES"];

// Each candidate: two in-bounds cells that connect to an out-of-bounds slot (col, row in grid units)
const EDGE_EXTENSIONS = [
  { line: [1, 2], col: 3, row: 0 },
  { line: [4, 5], col: 3, row: 1 },
  { line: [7, 8], col: 3, row: 2 },
  { line: [0, 1], col: -1, row: 0 },
  { line: [3, 4], col: -1, row: 1 },
  { line: [6, 7], col: -1, row: 2 },
  { line: [3, 6], col: 0, row: 3 },
  { line: [4, 7], col: 1, row: 3 },
  { line: [5, 8], col: 2, row: 3 },
  { line: [0, 3], col: 0, row: -1 },
  { line: [1, 4], col: 1, row: -1 },
  { line: [2, 5], col: 2, row: -1 },
  { line: [4, 8], col: 3, row: 3 },
  { line: [4, 6], col: -1, row: 3 },
  { line: [0, 4], col: -1, row: -1 },
  { line: [2, 4], col: 3, row: -1 },
];

let board = Array(9).fill(null);
let currentPlayer = "X";
let gameOver = false;
let mode = "ai"; // "ai" | "pvp"
let aiThinking = false;
let scores = { X: 0, O: 0, draw: 0 };
let typingTimer = null;

function isUnbeatableMode() {
  return mode === "ai" && difficultyEl.value === "hard";
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function initBackgroundSparks() {
  if (!bgSparksEl) return;
  for (let i = 0; i < 18; i++) {
    const spark = document.createElement("span");
    spark.className = "bg-spark";
    spark.style.left = `${Math.random() * 100}%`;
    spark.style.animationDuration = `${8 + Math.random() * 12}s`;
    spark.style.animationDelay = `${-Math.random() * 16}s`;
    spark.style.opacity = String(0.25 + Math.random() * 0.45);
    bgSparksEl.appendChild(spark);
  }
}

function setAvatarMood(mood) {
  avatarEl.dataset.mood = mood;
}

function stopTalking() {
  if (typingTimer) {
    clearInterval(typingTimer);
    typingTimer = null;
  }
  avatarEl.classList.remove("is-talking");
}

function speakMessage(text, mood = "idle", tone = "neutral") {
  stopTalking();
  setAvatarMood(mood);
  commsPanelEl.dataset.tone = tone;

  if (!text) {
    tauntEl.textContent = "";
    return;
  }

  tauntEl.textContent = "";
  avatarEl.classList.add("is-talking");
  let idx = 0;

  typingTimer = setInterval(() => {
    idx += 1;
    tauntEl.textContent = text.slice(0, idx);
    if (idx >= text.length) {
      stopTalking();
    }
  }, 18);
}

function createMarkSvg(player) {
  if (player === "X") {
    return `
      <svg class="mark-svg mark-x" viewBox="0 0 100 100" aria-hidden="true">
        <line x1="20" y1="20" x2="80" y2="80" />
        <line x1="80" y1="20" x2="20" y2="80" />
      </svg>
    `;
  }
  return `
    <svg class="mark-svg mark-o" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="32" />
    </svg>
  `;
}

function getWinner(state) {
  for (const [a, b, c] of WIN_LINES) {
    if (state[a] && state[a] === state[b] && state[a] === state[c]) {
      return { winner: state[a], line: [a, b, c] };
    }
  }
  return null;
}

function emptyIndices(state) {
  const result = [];
  for (let i = 0; i < state.length; i++) {
    if (state[i] === null) result.push(i);
  }
  return result;
}

function hasImmediateThreat(state, player) {
  return WIN_LINES.some(([a, b, c]) => {
    const vals = [state[a], state[b], state[c]];
    return vals.filter((v) => v === player).length === 2 && vals.includes(null);
  });
}

function updateTurnHighlight() {
  cardXEl.classList.toggle("active-turn", !gameOver && currentPlayer === "X");
  cardOEl.classList.toggle("active-turn", !gameOver && currentPlayer === "O");
}

function renderBoard() {
  boardEl.dataset.turn = currentPlayer;
  cells.forEach((cell, idx) => {
    const val = board[idx];
    if (val) {
      if (cell.dataset.mark !== val) {
        cell.dataset.mark = val;
        cell.innerHTML = createMarkSvg(val);
      }
      cell.dataset.preview = "";
      cell.classList.add(val.toLowerCase());
      cell.disabled = true;
    } else {
      if (cell.dataset.mark) {
        delete cell.dataset.mark;
        cell.innerHTML = "";
      }
      cell.classList.remove("x", "o", "win");
      cell.dataset.preview = gameOver || aiThinking ? "" : currentPlayer;
      cell.disabled = gameOver || aiThinking;
    }
  });
  updateTurnHighlight();
}

function bumpScore(el) {
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
}

function updateScoreboard(changedKey = null) {
  scoreXEl.textContent = String(scores.X);
  scoreOEl.textContent = String(scores.O);
  scoreDrawEl.textContent = String(scores.draw);
  if (changedKey === "X") bumpScore(scoreXEl);
  if (changedKey === "O") bumpScore(scoreOEl);
  if (changedKey === "draw") bumpScore(scoreDrawEl);
}

function setStatus(html) {
  statusEl.innerHTML = html;
}

function spawnParticles(originXPercent, originYPercent, colors) {
  const count = 18;
  for (let i = 0; i < count; i++) {
    const p = document.createElement("span");
    p.className = "particle";
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
    const dist = 42 + Math.random() * 68;
    p.style.left = `${originXPercent}%`;
    p.style.top = `${originYPercent}%`;
    p.style.background = pickRandom(colors);
    p.style.setProperty("--tx", `${Math.cos(angle) * dist}px`);
    p.style.setProperty("--ty", `${Math.sin(angle) * dist}px`);
    p.style.setProperty("--rot", `${Math.round(Math.random() * 360)}deg`);
    particlesEl.appendChild(p);
    p.addEventListener("animationend", () => p.remove(), { once: true });
  }
}

function triggerShake() {
  boardStageEl.classList.remove("shake");
  void boardStageEl.offsetWidth;
  boardStageEl.classList.add("shake");
}

function clearExtraCell() {
  const existing = boardStageEl.querySelector(".extra-cell");
  if (existing) existing.remove();
  particlesEl.innerHTML = "";
}

function finishRound(result) {
  gameOver = true;
  if (result) {
    for (const idx of result.line) {
      cells[idx].classList.add("win");
    }
    scores[result.winner] += 1;
    const colorClass = result.winner === "X" ? "x-color" : "o-color";
    const name =
      mode === "ai" && result.winner === "O"
        ? "AI (O)"
        : `Player ${result.winner}`;
    setStatus(`<span class="${colorClass}">${name}</span> wins!`);
    updateScoreboard(result.winner);

    if (mode === "ai") {
      if (result.winner === "O") {
        document.body.dataset.state = "win-o";
        speakMessage(pickRandom(LINES.aiWin), "win", "defeat");
      } else {
        document.body.dataset.state = "win-x";
        speakMessage(pickRandom(LINES.playerWin), "lose", "victory");
      }
    } else {
      document.body.dataset.state = result.winner === "X" ? "win-x" : "win-o";
      speakMessage(`Player ${result.winner} takes the round!`, "win", "victory");
    }

    spawnParticles(
      50,
      50,
      result.winner === "X"
        ? ["#38bdf8", "#22c55e", "#bae6fd"]
        : ["#fb7185", "#22c55e", "#fecdd3"]
    );
  } else {
    scores.draw += 1;
    setStatus("It's a draw!");
    updateScoreboard("draw");
    document.body.dataset.state = "draw";
    if (mode === "ai") {
      speakMessage(pickRandom(LINES.normalDraw), "idle", "neutral");
    } else {
      speakMessage("A draw! Rematch?", "idle", "neutral");
    }
  }
  renderBoard();
}

function getTwoInRowExtensions() {
  return EDGE_EXTENSIONS.filter(
    ({ line }) => board[line[0]] === "O" && board[line[1]] === "O"
  );
}

function triggerExtraBoxPrank() {
  const twoInRow = getTwoInRowExtensions();
  if (twoInRow.length === 0) return false;

  clearExtraCell();
  const { line, col, row } = pickRandom(twoInRow);

  const extra = document.createElement("div");
  extra.className = "extra-cell";
  extra.innerHTML = createMarkSvg("O");
  extra.dataset.badge = pickRandom(PRANK_BADGES);
  extra.style.left = `calc(${col} * (100% + 9px) / 3)`;
  extra.style.top = `calc(${row} * (100% + 9px) / 3)`;
  boardStageEl.appendChild(extra);

  gameOver = true;
  scores.O += 1;
  updateScoreboard("O");
  renderBoard();

  for (const idx of line) {
    cells[idx].classList.add("win");
  }

  document.body.dataset.state = "prank";
  triggerShake();
  spawnParticles(((col + 0.5) / 3) * 100, ((row + 0.5) / 3) * 100, [
    "#fb7185",
    "#22c55e",
    "#facc15",
    "#fecdd3",
  ]);
  setStatus(`<span class="o-color">AI (O)</span> wins!`);
  speakMessage(pickRandom(LINES.prankReveal), "prank", "prank");
  return true;
}

function makeMove(idx, player) {
  if (board[idx] !== null || gameOver) return false;
  board[idx] = player;

  const result = getWinner(board);
  if (result) {
    renderBoard();
    finishRound(result);
    return true;
  }

  if (emptyIndices(board).length === 0) {
    renderBoard();
    // Strict endgame condition: Prank triggers ONLY on a draw in Unbeatable Mode
    if (isUnbeatableMode() && getTwoInRowExtensions().length > 0) {
      aiThinking = true;
      setStatus("Draw...?");
      speakMessage("Wait... a draw? Hold on.", "annoyed", "neutral");
      renderBoard();
      setTimeout(() => {
        aiThinking = false;
        triggerExtraBoxPrank();
      }, 750);
      return true;
    }
    finishRound(null);
    return true;
  }

  currentPlayer = player === "X" ? "O" : "X";
  const colorClass = currentPlayer === "X" ? "x-color" : "o-color";
  const turnLabel =
    mode === "ai" && currentPlayer === "O"
      ? "Thinking..."
      : `<span class="${colorClass}">${currentPlayer}</span>'s turn`;
  setStatus(turnLabel);
  renderBoard();
  return true;
}

function minimax(state, depth, isMaximizing) {
  const result = getWinner(state);
  if (result) {
    return result.winner === "O" ? 10 - depth : depth - 10;
  }
  const available = emptyIndices(state);
  if (available.length === 0) return 0;

  if (isMaximizing) {
    let best = -Infinity;
    for (const idx of available) {
      state[idx] = "O";
      best = Math.max(best, minimax(state, depth + 1, false));
      state[idx] = null;
    }
    return best;
  } else {
    let best = Infinity;
    for (const idx of available) {
      state[idx] = "X";
      best = Math.min(best, minimax(state, depth + 1, true));
      state[idx] = null;
    }
    return best;
  }
}

function pickBestMove(state) {
  const available = emptyIndices(state);
  let bestScore = -Infinity;
  let bestMoves = [];

  for (const idx of available) {
    state[idx] = "O";
    const score = minimax(state, 0, false);
    state[idx] = null;
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [idx];
    } else if (score === bestScore) {
      bestMoves.push(idx);
    }
  }

  // Among equally optimal Minimax moves, prefer one that pairs with an existing O on an edge
  const edgePreferred = bestMoves.filter((idx) =>
    EDGE_EXTENSIONS.some(
      ({ line }) =>
        (line[0] === idx && state[line[1]] === "O") ||
        (line[1] === idx && state[line[0]] === "O")
    )
  );
  const pool = edgePreferred.length > 0 ? edgePreferred : bestMoves;
  return pickRandom(pool);
}

function findWinningMove(state, player) {
  for (const [a, b, c] of WIN_LINES) {
    const line = [a, b, c];
    const marks = line.map((idx) => state[idx]);
    if (marks.filter((m) => m === player).length === 2 && marks.includes(null)) {
      return line[marks.indexOf(null)];
    }
  }
  return null;
}

function pickAiMove() {
  const available = emptyIndices(board);
  if (available.length === 0) return null;

  const difficulty = difficultyEl.value;
  if (difficulty === "hard") {
    return pickBestMove([...board]);
  }

  // Both Easy and Medium always take an immediate win if available
  const winMove = findWinningMove(board, "O");
  if (winMove !== null) return winMove;

  const blockMove = findWinningMove(board, "X");

  if (difficulty === "easy") {
    // Blocks immediate threats 55% of the time; plays optimal Minimax 35% of the time
    if (blockMove !== null && Math.random() < 0.55) return blockMove;
    if (Math.random() < 0.35) return pickBestMove([...board]);
    return pickRandom(available);
  }

  // Medium: always blocks immediate threats and plays optimal Minimax 80% of the time
  if (blockMove !== null) return blockMove;
  if (Math.random() < 0.8) return pickBestMove([...board]);
  return pickRandom(available);
}

function handleCellClick(idx) {
  if (gameOver || aiThinking || board[idx] !== null) return;
  if (!makeMove(idx, currentPlayer)) return;

  if (mode === "ai" && !gameOver && currentPlayer === "O") {
    const playerThreat = hasImmediateThreat(board, "X");
    setAvatarMood(playerThreat ? "annoyed" : "thinking");
    aiThinking = true;
    renderBoard();

    setTimeout(() => {
      aiThinking = false;
      const move = pickAiMove();
      if (move !== null) {
        makeMove(move, "O");
        if (!gameOver) {
          if (playerThreat) {
            speakMessage(pickRandom(LINES.playerThreat), "annoyed", "neutral");
          } else if (hasImmediateThreat(board, "O")) {
            speakMessage(pickRandom(LINES.aiStrong), "confident", "neutral");
          } else if (Math.random() < 0.65) {
            speakMessage(pickRandom(LINES.aiMistakeMock), "smug", "neutral");
          } else {
            setAvatarMood("idle");
          }
        }
      }
    }, 360);
  }
}

function updateModeTag() {
  if (mode === "pvp") {
    modeTagEl.textContent = "2P LOCAL";
    modeTagEl.classList.add("is-pvp");
    modeTagEl.classList.remove("is-normal");
  } else if (difficultyEl.value === "hard") {
    modeTagEl.textContent = "UNBEATABLE";
    modeTagEl.classList.remove("is-pvp", "is-normal");
  } else {
    modeTagEl.textContent = difficultyEl.value.toUpperCase();
    modeTagEl.classList.remove("is-pvp");
    modeTagEl.classList.add("is-normal");
  }
}

function startNewRound() {
  board = Array(9).fill(null);
  currentPlayer = "X";
  gameOver = false;
  aiThinking = false;
  document.body.dataset.state = "playing";
  clearExtraCell();
  setStatus(`<span class="x-color">X</span>'s turn`);
  renderBoard();

  if (mode === "ai") {
    speakerEl.textContent = "AURA-9 // AI";
    speakMessage(pickRandom(LINES.greetAi), "idle", "neutral");
  } else {
    speakerEl.textContent = "MATCH REFEREE";
    speakMessage(LINES.greetPvp, "idle", "neutral");
  }
}

function resetScores() {
  scores = { X: 0, O: 0, draw: 0 };
  updateScoreboard();
  startNewRound();
}

cells.forEach((cell, idx) => {
  cell.addEventListener("click", () => handleCellClick(idx));
});

modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const nextMode = btn.dataset.mode;
    if (nextMode === mode) return;
    mode = nextMode;
    modeButtons.forEach((b) => b.classList.toggle("active", b === btn));
    difficultyEl.disabled = mode !== "ai";
    oLabelEl.textContent = mode === "ai" ? "AI (O)" : "Player O";
    updateModeTag();
    resetScores();
  });
});

difficultyEl.addEventListener("change", () => {
  updateModeTag();
  startNewRound();
});

newRoundBtn.addEventListener("click", startNewRound);
resetScoresBtn.addEventListener("click", resetScores);

document.addEventListener("keydown", (e) => {
  if (e.key >= "1" && e.key <= "9") {
    handleCellClick(Number(e.key) - 1);
  } else if (e.key.toLowerCase() === "r") {
    startNewRound();
  }
});

initBackgroundSparks();
updateModeTag();
startNewRound();
updateScoreboard();
