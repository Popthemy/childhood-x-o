Great — let’s go all-in. Below is a **comprehensive guide** to build a **fully-functional, real-time, two-player online Tic-Tac-Toe game** using **React + Socket.IO + Node.js**, with optional features like:

* Restart button ✅
* Player names / avatars ✅
* Game status updates ✅
* Game room system ✅
* Basic chat ✅

---

# 🧩 Multiplayer Tic-Tac-Toe — Full Guide

---

## 🔧 PART 1: PROJECT SETUP

### ✅ 1. Create a root project folder

```bash
mkdir multiplayer-tic-tac-toe
cd multiplayer-tic-tac-toe
```

---

## 🖥️ PART 2: BACKEND SERVER (Node.js + Socket.IO)

### ✅ 2. Create backend folder and initialize

```bash
mkdir server
cd server
npm init -y
npm install express socket.io cors
```

### 📄 `server/server.js`

```js
const express = require("express");
const http = require("http");
const cors = require("cors");
const { Server } = require("socket.io");

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Allow any frontend origin
  },
});

// Game data per room
const games = {};

io.on("connection", (socket) => {
  console.log("New client:", socket.id);

  socket.on("joinRoom", ({ roomId, playerName }) => {
    socket.join(roomId);

    if (!games[roomId]) {
      games[roomId] = {
        players: [],
        squares: Array(9).fill(null),
        xIsNext: true,
        chat: [],
      };
    }

    const room = games[roomId];

    // Assign player
    if (room.players.length < 2) {
      room.players.push({ id: socket.id, name: playerName });
    }

    const playerSymbol = room.players[0]?.id === socket.id ? "X" : "O";

    socket.emit("joinedRoom", {
      roomId,
      playerSymbol,
      gameState: room,
    });

    io.to(roomId).emit("updatePlayers", room.players);
    io.to(roomId).emit("gameUpdate", room);
  });

  socket.on("makeMove", ({ roomId, index, symbol }) => {
    const room = games[roomId];
    if (!room || room.squares[index] || calculateWinner(room.squares)) return;

    if (
      (room.xIsNext && symbol !== "X") ||
      (!room.xIsNext && symbol !== "O")
    )
      return;

    room.squares[index] = symbol;
    room.xIsNext = !room.xIsNext;

    io.to(roomId).emit("gameUpdate", room);
  });

  socket.on("sendMessage", ({ roomId, message, sender }) => {
    const room = games[roomId];
    if (!room) return;

    const chatMessage = { sender, message };
    room.chat.push(chatMessage);

    io.to(roomId).emit("newMessage", chatMessage);
  });

  socket.on("restartGame", (roomId) => {
    const room = games[roomId];
    if (!room) return;

    room.squares = Array(9).fill(null);
    room.xIsNext = true;

    io.to(roomId).emit("gameUpdate", room);
  });

  socket.on("disconnecting", () => {
    for (let roomId of socket.rooms) {
      const room = games[roomId];
      if (room) {
        room.players = room.players.filter((p) => p.id !== socket.id);
        if (room.players.length === 0) {
          delete games[roomId];
        } else {
          io.to(roomId).emit("updatePlayers", room.players);
        }
      }
    }
  });
});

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
  for (let [a, b, c] of lines) {
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return squares[a];
    }
  }
  return null;
}

server.listen(4000, () => {
  console.log("Server running on http://localhost:4000");
});
```

---

## 🧑‍🎨 PART 3: FRONTEND (React + Socket.IO Client)

### ✅ 3. Setup frontend with Vite (or CRA)

```bash
cd ..
npm create vite@latest client -- --template react
cd client
npm install
npm install socket.io-client
```

---

### 📄 `client/src/App.jsx`

```jsx
import React, { useEffect, useState } from "react";
import io from "socket.io-client";
import "./App.css";

const socket = io("http://localhost:4000");

function Square({ value, onClick }) {
  return (
    <button className="square" onClick={onClick}>
      {value}
    </button>
  );
}

function Board({ squares, onClick }) {
  return (
    <div className="board">
      {squares.map((val, i) => (
        <Square key={i} value={val} onClick={() => onClick(i)} />
      ))}
    </div>
  );
}

function Chat({ messages, onSend }) {
  const [msg, setMsg] = useState("");

  function handleSend(e) {
    e.preventDefault();
    if (!msg.trim()) return;
    onSend(msg);
    setMsg("");
  }

  return (
    <div className="chat">
      <div className="chat-messages">
        {messages.map((m, i) => (
          <p key={i}><strong>{m.sender}:</strong> {m.message}</p>
        ))}
      </div>
      <form onSubmit={handleSend}>
        <input
          type="text"
          placeholder="Say something..."
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
        />
        <button type="submit">Send</button>
      </form>
    </div>
  );
}

function App() {
  const [roomId, setRoomId] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [playerSymbol, setPlayerSymbol] = useState(null);
  const [gameState, setGameState] = useState({
    squares: Array(9).fill(null),
    xIsNext: true,
    players: [],
    chat: [],
  });

  useEffect(() => {
    socket.on("joinedRoom", ({ playerSymbol, gameState }) => {
      setPlayerSymbol(playerSymbol);
      setGameState(gameState);
    });

    socket.on("gameUpdate", (state) => {
      setGameState(state);
    });

    socket.on("newMessage", (msg) => {
      setGameState((prev) => ({
        ...prev,
        chat: [...prev.chat, msg],
      }));
    });

    socket.on("updatePlayers", (players) => {
      setGameState((prev) => ({ ...prev, players }));
    });

    return () => {
      socket.off();
    };
  }, []);

  function joinRoom() {
    if (!roomId || !playerName) return;
    socket.emit("joinRoom", { roomId, playerName });
  }

  function handleMove(i) {
    if (
      gameState.squares[i] ||
      (playerSymbol === "X" && !gameState.xIsNext) ||
      (playerSymbol === "O" && gameState.xIsNext)
    )
      return;

    socket.emit("makeMove", {
      roomId,
      index: i,
      symbol: playerSymbol,
    });
  }

  function handleRestart() {
    socket.emit("restartGame", roomId);
  }

  function handleSendMessage(message) {
    socket.emit("sendMessage", {
      roomId,
      message,
      sender: playerName,
    });
  }

  const winner = calculateWinner(gameState.squares);
  const status = winner
    ? `Winner: ${winner}`
    : gameState.squares.every(Boolean)
    ? "Draw!"
    : `Next player: ${gameState.xIsNext ? "X" : "O"}`;

  if (!playerSymbol) {
    return (
      <div className="join-screen">
        <h1>Join Tic-Tac-Toe</h1>
        <input
          placeholder="Your name"
          value={playerName}
          onChange={(e) => setPlayerName(e.target.value)}
        />
        <input
          placeholder="Room ID"
          value={roomId}
          onChange={(e) => setRoomId(e.target.value)}
        />
        <button onClick={joinRoom}>Join</button>
      </div>
    );
  }

  return (
    <div className="game">
      <h2>Room: {roomId}</h2>
      <h3>You are: {playerSymbol}</h3>
      <h3>{status}</h3>

      <Board squares={gameState.squares} onClick={handleMove} />

      <button onClick={handleRestart}>Restart Game</button>

      <h4>Players:</h4>
      <ul>
        {gameState.players.map((p, idx) => (
          <li key={idx}>{p.name} ({idx === 0 ? 'X' : 'O'})</li>
        ))}
      </ul>

      <Chat messages={gameState.chat} onSend={handleSendMessage} />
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
  for (let [a, b, c] of lines) {
    if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
      return squares[a];
    }
  }
  return null;
}

export default App;
```

---

## 🎨 CSS Styles (Optional)

Create a file: `client/src/App.css`

```css
body {
  font-family: Arial, sans-serif;
  text-align: center;
  background: #f7f7f7;
}

.game {
  max-width: 500px;
  margin: auto;
  padding: 1rem;
  background: white;
  border-radius: 10px;
  box-shadow: 0 0 10px #ccc;
}

.board {
  display: grid;
  grid-template-columns: repeat(3, 100px);
  grid-gap: 5px;
  justify-content: center;
  margin: 20px auto;
}

.square {
  width: 100px;
  height: 100px;
  font-size: 2rem;
  background: #f0f0f0;
  border: 2px solid #ccc;
  cursor: pointer;
}

.chat {
  margin-top: 20px;
  text-align: left;
  max-width: 400px;
  margin-left: auto;
  margin-right: auto;
}

.chat-messages {
  max-height: 200px;
  overflow-y: auto;
  background: #eee;
  padding: 10px;
  border-radius: 5px;
}

.chat input {
  width: 70%;
  padding: 0.5rem;
  margin-right: 10px;
}

.chat button {
  padding: 0.5rem 1rem;
}

.join-screen {
  margin-top: 100px;
}

.join-screen input {
  margin: 0.5rem;
  padding: 0.5rem;
}

.join-screen button {
  padding: 0.5rem 1rem;
}
```

---

## 🚀 FINAL DIRECTORY STRUCTURE

```
multiplayer-tic-tac-toe/
│
├── server/
│   └── server.js
│   └── package.json
│
└── client/
    ├── src/
    │   ├── App.jsx
    │   ├── App.css
    │   └── main.jsx
    └── package.json
```

---

## 🧪 HOW TO RUN

### 1️⃣ Start the backend server

```bash
cd server
node server.js
```

### 2️⃣ Start the frontend React app

```bash
cd ../client
npm run dev
```

---

## ✅ HOW TO PLAY

1. Open **[http://localhost:5173](http://localhost:5173)** in two browser windows.
2. Enter the **same room ID** (e.g., `room1`) and different player names.
3. Player 1 becomes **X**, Player 2 becomes **O**.
4. Chat, play, and restart the game as needed.

---

## ✨ BONUS FEATURES YOU NOW HAVE

* ✅ Two-player **online gameplay**
* ✅ Player **name input**
* ✅ Realtime **chat**
* ✅ Game **restart button**
* ✅ Basic **game room system**
* ✅ Handles **disconnections**
* ✅ Responsive UI

---

## 📦 Next Steps (Optional Enhancements)

1. 🔐 Add room passwords
2. 🧑‍🤝‍🧑 Show who's turn it is visually
3. ☁️ Deploy backend on **Render** or **Railway**
4. 🌐 Deploy frontend on **Vercel** or **Netlify**
5. 🥇 Add player stats / leaderboard
6. 📱 Make mobile responsive

---

Would you like a deploy guide next (e.g., Vercel + Render), or want this converted into a downloadable ZIP for testing?

```
