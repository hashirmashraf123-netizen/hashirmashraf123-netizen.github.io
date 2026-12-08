/* Tic Tac Toe – The Odin Project
   Lesson: Factory Functions and the Module Pattern
   Only four names are global: Gameboard, createPlayer, GameController, DisplayController.
   Everything else is private inside closures. Look for "ODIN:" comments. */

// ODIN: module pattern (IIFE) – there is only ONE board, so it runs once
const Gameboard = (() => {
  const board = Array(9).fill(""); // ODIN: private – not reachable from outside

  const getBoard = () => [...board]; // return a copy, so nobody can change the real board
  const placeMark = (index, mark) => {
    if (index < 0 || index > 8 || board[index] !== "") return false;
    board[index] = mark;
    return true;
  };
  const reset = () => board.fill("");
  const print = () => {
    const b = board.map((c) => c || "·");
    console.log(`\n ${b[0]} | ${b[1]} | ${b[2]}\n ${b[3]} | ${b[4]} | ${b[5]}\n ${b[6]} | ${b[7]} | ${b[8]}\n`);
  };
  return { getBoard, placeMark, reset, print };
})();

// ODIN: factory function – a normal function that returns an object (no `new`, no `this`)
function createPlayer(name, mark) {
  let wins = 0; // ODIN: private variable kept alive by a closure
  return {
    mark,
    getName: () => name,
    setName: (newName) => { name = newName.trim() || name; },
    getWins: () => wins,
    addWin: () => ++wins,
    resetWins: () => { wins = 0; },
  };
}

// ODIN: module pattern – game rules only, NO DOM code (so it also works in the console)
const GameController = (() => {
  const players = [createPlayer("Hashir", "X"), createPlayer("Guest", "O")];
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const history = []; // finished rounds – the data for the match report
  let ties = 0;
  let current = 0;      // index of the player whose turn it is
  let starter = 0;      // players take turns starting a round
  let moves = 0;
  let result = null;    // null while playing, then { winner, line } or { tie: true }

  const getCurrentPlayer = () => players[current];
  const getPlayers = () => players;
  const getResult = () => result;
  const getTies = () => ties;
  const getHistory = () => history.map((r) => ({ ...r }));

  const findWinningLine = (b) => LINES.find(([a, c, d]) => b[a] && b[a] === b[c] && b[a] === b[d]);

  function playRound(index) {
    if (result) return result;                                   // round already over
    if (!Gameboard.placeMark(index, getCurrentPlayer().mark)) return null; // taken / invalid
    moves++;
    const board = Gameboard.getBoard();
    const line = findWinningLine(board);
    if (line) {
      const winner = getCurrentPlayer();
      winner.addWin();
      result = { winner, line };
      history.push({ round: history.length + 1, result: `${winner.getName()} (${winner.mark}) won`, moves });
    } else if (board.every((c) => c !== "")) {
      ties++;
      result = { tie: true };
      history.push({ round: history.length + 1, result: "Tie", moves });
    } else {
      current = 1 - current;                                     // switch turns
    }
    if (result) Gameboard.print();
    return result;
  }

  function nextRound() {
    Gameboard.reset();
    starter = 1 - starter;  // the other player starts the next round
    current = starter;
    moves = 0;
    result = null;
  }

  function resetMatch() {
    players.forEach((p) => p.resetWins());
    history.length = 0;
    ties = 0;
    starter = 1;            // nextRound() flips this back to player X
    nextRound();
  }

  const setPlayerNames = (x, o) => { players[0].setName(x); players[1].setName(o); };

  return { playRound, nextRound, resetMatch, setPlayerNames, getCurrentPlayer, getPlayers, getResult, getTies, getHistory };
})();

// ODIN: module pattern – the ONLY part that touches the page
const DisplayController = (() => {
  const boardEl = document.getElementById("board");
  const statusEl = document.getElementById("status");

  // build the 9 cells once
  for (let i = 0; i < 9; i++) {
    const cell = document.createElement("button");
    cell.className = "cell";
    cell.type = "button";
    cell.dataset.index = i;
    boardEl.append(cell);
  }
  const cells = [...boardEl.children];

  function render() {
    const board = Gameboard.getBoard();
    const result = GameController.getResult();
    cells.forEach((cell, i) => {
      cell.textContent = board[i];
      cell.className = "cell" + (board[i] ? " " + board[i].toLowerCase() : "");
      cell.disabled = Boolean(board[i]) || Boolean(result);
      cell.setAttribute("aria-label", `Square ${i + 1}: ${board[i] || "empty"}`);
    });
    if (result && result.line) result.line.forEach((i) => cells[i].classList.add("win"));

    const p = GameController.getCurrentPlayer();
    statusEl.textContent = !result ? `${p.getName()}'s turn (${p.mark})`
      : result.tie ? "It's a tie! Click Next round."
      : `${result.winner.getName()} wins this round! 🎉`;
    renderReport();
  }

  function renderReport() {
    const [x, o] = GameController.getPlayers();
    const ties = GameController.getTies();
    const history = GameController.getHistory();
    document.getElementById("labelX").textContent = x.getName() + " (X)";
    document.getElementById("labelO").textContent = o.getName() + " (O)";
    document.getElementById("scoreX").textContent = x.getWins();
    document.getElementById("scoreO").textContent = o.getWins();
    document.getElementById("scoreT").textContent = ties;

    const total = history.length;
    const pct = (n) => (total ? Math.round((n / total) * 100) : 0);
    document.getElementById("barX").style.width = pct(x.getWins()) + "%";
    document.getElementById("barT").style.width = pct(ties) + "%";
    document.getElementById("barO").style.width = pct(o.getWins()) + "%";
    document.getElementById("shareText").textContent = total
      ? `${total} round${total > 1 ? "s" : ""}: ${x.getName()} ${pct(x.getWins())} % · ties ${pct(ties)} % · ${o.getName()} ${pct(o.getWins())} %`
      : "No rounds played yet.";

    const body = document.getElementById("logBody");
    body.textContent = "";
    if (!total) {
      body.innerHTML = '<tr class="none"><td colspan="3">Finished rounds appear here.</td></tr>';
      return;
    }
    history.slice().reverse().forEach((r) => {
      const tr = document.createElement("tr");
      [r.round, r.result, r.moves].forEach((v) => { const td = document.createElement("td"); td.textContent = v; tr.append(td); });
      body.append(tr);
    });
  }

  boardEl.addEventListener("click", (e) => {
    const cell = e.target.closest(".cell");
    if (!cell) return;
    GameController.playRound(Number(cell.dataset.index));
    render();
  });
  document.getElementById("nextBtn").addEventListener("click", () => { GameController.nextRound(); render(); });
  document.getElementById("resetBtn").addEventListener("click", () => { GameController.resetMatch(); render(); });
  document.getElementById("namesForm").addEventListener("submit", (e) => {
    e.preventDefault();
    GameController.setPlayerNames(document.getElementById("nameX").value, document.getElementById("nameO").value);
    render();
  });

  render();
  return { render };
})();
