import { useState, useEffect, useRef } from "react";

function Square({ value, onSquareClick, highlight }) {
  return (
    <button
      className={`square ${highlight ? "secondary" : ""}`}
      onClick={onSquareClick}
    >
      {value}
    </button>
  );
}

function checkWinStatus(xIsNext, winner, squares) {
  if (winner) {
    return "Winner: " + winner;
  }
  if (squares.every((play) => play !== null)) {
    return `Draw: Restart the game`;
  } else {
    return "Next player: " + (xIsNext ? "X" : "O");
  }
}

function Board({ xIsNext, squares, onPlay, winnerResult }) {
  const winner = winnerResult?.winner ?? "";
  const winningLines = winnerResult?.winLines ?? [];

  const status = checkWinStatus(xIsNext, winner, squares);

  function handleClick(i) {
    const nextSquares = squares.slice();
    if (squares[i] || calculateWinner(squares)) return;

    if (xIsNext) {
      nextSquares[i] = "X";
    } else {
      nextSquares[i] = "O";
    }
    onPlay(nextSquares);
  }

  const boardRows = [0, 1, 2].map((row) => (
    <div key={row} className="board-row">
      {[0, 1, 2].map((col) => {
        const boxNumber = row * 3 + col;
        return (
          <Square
            value={squares[boxNumber]}
            onSquareClick={() => handleClick(boxNumber)}
            highlight={winningLines.includes(boxNumber)}
          />
        );
      })}
    </div>
  ));

  return (
    <div className="board-arena">
      <div className="status">
        <h2>{status}</h2>
      </div>
      {boardRows}
    </div>
  );
}

export default function Game() {
  const [history, setHistory] = useState([Array(9).fill(null)]);
  const [currentMove, setCurrentMove] = useState(0);
  const xIsNext = currentMove % 2 === 0;
  const currentSquares = history[currentMove];

  function handlePlay(nextSquares) {
    const nextHistory = [...history.slice(0, currentMove + 1), nextSquares];
    setHistory(nextHistory);
    setCurrentMove(nextHistory.length - 1);
  }

  const winObj = calculateWinner(currentSquares);
  const winner = winObj?.winner;

  function jumpTo(nextMove) {
    setCurrentMove(nextMove);
  }

  const moves = history.map((squares, move) => {
    let description;
    if (move > 0) {
      description = "Go to move #" + move;
    } else {
      description = "Restart";
    }
    return (
      <li key={move}>
        <button onClick={() => jumpTo(move)}> {description}</button>
      </li>
    );
  });

  const audioRef = useRef(null);
  useEffect(() => {
    if (winner && audioRef.current){
      audioRef.current.currentTime= 0;
      audioRef.current.play().catch(e=> console.log('Autoplay prevented',e))
    }
  }, [winner]);

  return (
    <div className="game">
      <div className="game-board">
        <Board
          xIsNext={xIsNext}
          squares={currentSquares}
          onPlay={handlePlay}
          winnerResult={winObj}
        />
        <div className="game-info">
          <ol>{moves}</ol>
        </div>
      </div>
      <div>{winner && <Ribbon />}</div>
      <audio ref={audioRef}>
        <source src="winning-sound-effect.wav" type="audio/wav" />
      </audio>
    </div>
  );
}

function calculateWinner(squares) {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  for (let i = 0; i < lines.length; i++) {
    const [a, b, c] = lines[i];
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return { winner: squares[a], winLines: lines[i] };
    }
  }
  return null;
}

function Ribbon() {
  return (
    <div className="ribbons">
      {[...Array(50)].map((_, i) => (
        <div
          key={i}
          className="ribbon"
          style={{
            left: `${Math.random() * 100}%`,
            animationDelay: `${Math.random() * 2}s`,
          }}
        ></div>
      ))}
    </div>
  );
}
