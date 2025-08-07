const express = require('express');
const http = require('http');
const socketIO = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: '*',
  },
});

const users = {}; // userId => socket.id
const pendingRequests = {}; // astrologerId => [requests]

io.on('connection', (socket) => {
  console.log('🔌 Connected:', socket.id);

  socket.on('register', (userId) => {
    users[userId] = socket.id;
    console.log(`✅ Registered ${userId} -> ${socket.id}`);
  });

  socket.on('chat_request', (data) => {
    const { astrologerId } = data;
    if (!pendingRequests[astrologerId]) {
      pendingRequests[astrologerId] = [];
    }
    pendingRequests[astrologerId].push(data);

    const targetSocket = users[astrologerId];
    if (targetSocket) {
      io.to(targetSocket).emit('incoming_requests', pendingRequests[astrologerId]);
    }
  });

  socket.on('accept_chat', ({ astrologerId, userId }) => {
    const userSocket = users[userId];
    if (userSocket) {
      io.to(userSocket).emit('chat_accepted', { astrologerId, userId });
    }
  });

  socket.on('reject_chat', ({ astrologerId, userId }) => {
    const userSocket = users[userId];
    if (userSocket) {
      io.to(userSocket).emit('chat_rejected');
    }
  });

  socket.on('disconnect', () => {
    const disconnectedUser = Object.keys(users).find((key) => users[key] === socket.id);
    if (disconnectedUser) {
      delete users[disconnectedUser];
      console.log(`❌ Disconnected: ${disconnectedUser}`);
    }
  });
});

const PORT = 4000;
server.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
