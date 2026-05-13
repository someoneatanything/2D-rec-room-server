const WebSocket = require('ws');

const PORT = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port: PORT });

const rooms = {};

wss.on('connection', (ws) => {
  let playerRoom = null;
  let playerId = Math.random().toString(36).slice(2, 8);

  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }

    if (msg.type === 'join') {
      playerRoom = msg.room || 'default';
      if (!rooms[playerRoom]) rooms[playerRoom] = new Set();
      rooms[playerRoom].add(ws);
      ws.send(JSON.stringify({ type: 'id', id: playerId }));
      broadcast(playerRoom, { type: 'join', id: playerId }, ws);
    }

    if (msg.type === 'move' && playerRoom) {
      broadcast(playerRoom, { type: 'move', id: playerId, x: msg.x, y: msg.y });
    }

    if (msg.type === 'chat' && playerRoom) {
      broadcast(playerRoom, { type: 'chat', id: playerId, text: msg.text });
    }
  });

  ws.on('close', () => {
    if (playerRoom && rooms[playerRoom]) {
      rooms[playerRoom].delete(ws);
      broadcast(playerRoom, { type: 'leave', id: playerId });
    }
  });
});

function broadcast(room, data, exclude = null) {
  const str = JSON.stringify(data);
  rooms[room]?.forEach(client => {
    if (client !== exclude && client.readyState === WebSocket.OPEN)
      client.send(str);
  });
}

console.log('Server running on port', PORT);
