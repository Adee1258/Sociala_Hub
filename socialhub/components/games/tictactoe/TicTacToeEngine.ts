/**
 * TicTacToeEngine.ts — Pure Game & AI Logic for Tic Tac Toe.
 *
 * Provides:
 * - Win condition detection & winning line coordinates (for laser stroke animation)
 * - Intelligent AI with 3 difficulties (Casual, Competitive, Grandmaster Minimax)
 * - Move validation and draw checking
 */

export type PlayerMark = 'X' | 'O';
export type CellValue = PlayerMark | null;
export type BoardState = CellValue[];

export interface WinResult {
  winner: PlayerMark;
  line: [number, number, number]; // index of 3 winning cells
  direction: 'row' | 'col' | 'diag-main' | 'diag-anti';
  lineIndex: number; // 0, 1, 2
}

export const WINNING_COMBOS: {
  line: [number, number, number];
  direction: 'row' | 'col' | 'diag-main' | 'diag-anti';
  lineIndex: number;
}[] = [
  // Rows
  { line: [0, 1, 2], direction: 'row', lineIndex: 0 },
  { line: [3, 4, 5], direction: 'row', lineIndex: 1 },
  { line: [6, 7, 8], direction: 'row', lineIndex: 2 },
  // Columns
  { line: [0, 3, 6], direction: 'col', lineIndex: 0 },
  { line: [1, 4, 7], direction: 'col', lineIndex: 1 },
  { line: [2, 5, 8], direction: 'col', lineIndex: 2 },
  // Diagonals
  { line: [0, 4, 8], direction: 'diag-main', lineIndex: 0 },
  { line: [2, 4, 6], direction: 'diag-anti', lineIndex: 1 },
];

/** Check if current board has a winner */
export function checkWin(board: BoardState): WinResult | null {
  for (const combo of WINNING_COMBOS) {
    const [a, b, c] = combo.line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return {
        winner: board[a] as PlayerMark,
        line: combo.line,
        direction: combo.direction,
        lineIndex: combo.lineIndex,
      };
    }
  }
  return null;
}

/** Check if the board is completely full without a winner (Draw) */
export function isBoardFull(board: BoardState): boolean {
  return board.every((cell) => cell !== null);
}

/** Get list of all empty cell indices */
export function getAvailableMoves(board: BoardState): number[] {
  const moves: number[] = [];
  board.forEach((cell, idx) => {
    if (cell === null) moves.push(idx);
  });
  return moves;
}

// ── Minimax Algorithm for Grandmaster AI ──────────────────────────────────────

function minimax(
  board: BoardState,
  depth: number,
  isMaximizing: boolean,
  aiMark: PlayerMark,
  humanMark: PlayerMark
): number {
  const win = checkWin(board);
  if (win) {
    return win.winner === aiMark ? 10 - depth : depth - 10;
  }
  if (isBoardFull(board)) return 0;

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (const move of getAvailableMoves(board)) {
      board[move] = aiMark;
      const score = minimax(board, depth + 1, false, aiMark, humanMark);
      board[move] = null;
      bestScore = Math.max(score, bestScore);
    }
    return bestScore;
  } else {
    let bestScore = Infinity;
    for (const move of getAvailableMoves(board)) {
      board[move] = humanMark;
      const score = minimax(board, depth + 1, true, aiMark, humanMark);
      board[move] = null;
      bestScore = Math.min(score, bestScore);
    }
    return bestScore;
  }
}

/** Find the absolute best move using Minimax */
export function getBestMoveMinimax(
  board: BoardState,
  aiMark: PlayerMark = 'O',
  humanMark: PlayerMark = 'X'
): number {
  let bestScore = -Infinity;
  let bestMove = -1;
  const available = getAvailableMoves(board);

  // If board is empty or only 1 move made, prioritize center or corners
  if (available.length === 9) return 4; // center
  if (available.length === 8 && board[4] === null) return 4;

  for (const move of available) {
    board[move] = aiMark;
    const score = minimax(board, 0, false, aiMark, humanMark);
    board[move] = null;
    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }

  return bestMove !== -1 ? bestMove : available[0];
}

/** Find smart move based on difficulty setting */
export function getAIMove(
  board: BoardState,
  difficulty: 'casual' | 'competitive' | 'grandmaster',
  aiMark: PlayerMark = 'O',
  humanMark: PlayerMark = 'X'
): number {
  const available = getAvailableMoves(board);
  if (available.length === 0) return -1;

  if (difficulty === 'grandmaster') {
    return getBestMoveMinimax([...board], aiMark, humanMark);
  }

  // 1. Can AI win in 1 move? Take it!
  for (const move of available) {
    const copy = [...board];
    copy[move] = aiMark;
    if (checkWin(copy)?.winner === aiMark) {
      return move;
    }
  }

  // 2. Can Human win in 1 move? Block it!
  for (const move of available) {
    const copy = [...board];
    copy[move] = humanMark;
    if (checkWin(copy)?.winner === humanMark) {
      return move;
    }
  }

  if (difficulty === 'competitive') {
    // Take center if available
    if (board[4] === null) return 4;
    // Take corners
    const corners = [0, 2, 6, 8].filter((i) => board[i] === null);
    if (corners.length > 0 && Math.random() < 0.75) {
      return corners[Math.floor(Math.random() * corners.length)];
    }
    return available[Math.floor(Math.random() * available.length)];
  }

  // Casual mode: 60% center/smart, 40% random
  if (Math.random() < 0.6) {
    if (board[4] === null) return 4;
    return available[Math.floor(Math.random() * available.length)];
  }

  return available[Math.floor(Math.random() * available.length)];
}
