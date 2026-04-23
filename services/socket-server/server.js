const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3006;

const io = socketIO(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true
  },
  transports: ['websocket', 'polling']
});

app.use(cors());
app.use(express.json());

// ===== TRACKING DE USUARIOS Y SUBASTAS ACTIVAS =====
const activeUsers = new Map();
const auctionWatchers = new Map();

// ===== MIDDLEWARES =====
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'Socket Server',
    activeConnections: io.engine.clientsCount,
    activeAuctions: auctionWatchers.size
  });
});

// ===== SOCKET.IO EVENTS =====

io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  
  if (!token) {
    return next(new Error('Authentication error'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_secret');
    socket.userId = decoded.userId;
    socket.userEmail = decoded.email;
    next();
  } catch (error) {
    next(new Error('Authentication error'));
  }
});

// Conectar usuario
io.on('connection', (socket) => {
  console.log(`✅ Usuario conectado: ${socket.userId} (Socket: ${socket.id})`);
  
  activeUsers.set(socket.userId, {
    socketId: socket.id,
    email: socket.userEmail,
    connectedAt: new Date()
  });

  // Notificar conexión
  io.emit('user:connected', {
    userId: socket.userId,
    totalOnline: activeUsers.size
  });

  // ===== SUBASTAS EN VIVO =====

  // Unirse a sala de subasta
  socket.on('auction:watch', (auctionId) => {
    socket.join(`auction:${auctionId}`);
    
    if (!auctionWatchers.has(auctionId)) {
      auctionWatchers.set(auctionId, new Set());
    }
    auctionWatchers.get(auctionId).add(socket.userId);

    const watcherCount = auctionWatchers.get(auctionId).size;
    console.log(`👁️ Usuario ${socket.userId} observando subasta ${auctionId} (Observadores: ${watcherCount})`);

    io.to(`auction:${auctionId}`).emit('auction:watchers', {
      auctionId,
      count: watcherCount
    });
  });

  // Abandonar sala de subasta
  socket.on('auction:unwatch', (auctionId) => {
    socket.leave(`auction:${auctionId}`);
    
    if (auctionWatchers.has(auctionId)) {
      auctionWatchers.get(auctionId).delete(socket.userId);
      const watcherCount = auctionWatchers.get(auctionId).size;

      io.to(`auction:${auctionId}`).emit('auction:watchers', {
        auctionId,
        count: watcherCount
      });

      if (watcherCount === 0) {
        auctionWatchers.delete(auctionId);
      }
    }
  });

  // ===== PUJAS EN TIEMPO REAL =====

  // Nueva puja
  socket.on('bid:new', (data) => {
    const { auctionId, bidAmount, bidderId, bidId } = data;

    const bidEvent = {
      bidId,
      auctionId,
      bidderId,
      bidAmount,
      bidderName: socket.userEmail?.split('@')[0] || 'Anónimo',
      timestamp: new Date().toISOString()
    };

    console.log(`📊 Nueva puja: ${bidAmount} en subasta ${auctionId}`);

    // Emitir a todos los observadores de la subasta
    io.to(`auction:${auctionId}`).emit('bid:received', bidEvent);

    // Notificar al servidor de subastas
    socket.emit('bid:confirmed', { status: 'success', bidId });
  });

  // ===== NOTIFICACIONES =====

  // Enviar notificación a usuario específico
  socket.on('notification:send', (data) => {
    const { targetUserId, type, message, auctionId } = data;
    
    const userSocket = Array.from(activeUsers.entries()).find(
      ([userId]) => userId === targetUserId
    );

    if (userSocket) {
      io.to(userSocket[1].socketId).emit('notification:received', {
        type,
        message,
        auctionId,
        timestamp: new Date().toISOString()
      });
    }
  });

  // Broadcast notificación
  socket.on('notification:broadcast', (data) => {
    const { type, message } = data;
    io.emit('notification:received', {
      type,
      message,
      timestamp: new Date().toISOString()
    });
  });

  // ===== ESTADO DE SUBASTAS =====

  // Subasta finalizada
  socket.on('auction:ended', (auctionId) => {
    io.to(`auction:${auctionId}`).emit('auction:finished', {
      auctionId,
      timestamp: new Date().toISOString(),
      message: 'Esta subasta ha finalizado'
    });
    auctionWatchers.delete(auctionId);
  });

  // Subasta cancelada
  socket.on('auction:cancelled', (auctionId) => {
    io.to(`auction:${auctionId}`).emit('auction:cancelled', {
      auctionId,
      timestamp: new Date().toISOString(),
      message: 'Esta subasta ha sido cancelada'
    });
    auctionWatchers.delete(auctionId);
  });

  // ===== CHAT EN VIVO (Opcional) =====

  // Mensaje en chat de subasta
  socket.on('chat:message', (data) => {
    const { auctionId, message } = data;

    const chatMessage = {
      userId: socket.userId,
      userName: socket.userEmail?.split('@')[0] || 'Anónimo',
      message,
      timestamp: new Date().toISOString()
    };

    io.to(`auction:${auctionId}`).emit('chat:new', chatMessage);
  });

  // ===== DESCONEXIÓN =====

  socket.on('disconnect', () => {
    console.log(`❌ Usuario desconectado: ${socket.userId} (Socket: ${socket.id})`);
    
    activeUsers.delete(socket.userId);

    // Limpiar referencias de subastas
    for (const [auctionId, watchers] of auctionWatchers.entries()) {
      if (watchers.has(socket.userId)) {
        watchers.delete(socket.userId);
        const watcherCount = watchers.size;
        
        io.to(`auction:${auctionId}`).emit('auction:watchers', {
          auctionId,
          count: watcherCount
        });

        if (watcherCount === 0) {
          auctionWatchers.delete(auctionId);
        }
      }
    }

    io.emit('user:disconnected', {
      userId: socket.userId,
      totalOnline: activeUsers.size
    });
  });

  // ===== MANEJO DE ERRORES =====

  socket.on('error', (error) => {
    console.error(`Socket error for ${socket.userId}:`, error);
  });
});

// ===== RUTAS REST =====

app.get('/stats', (req, res) => {
  const stats = {
    activeUsers: activeUsers.size,
    activeAuctions: auctionWatchers.size,
    auctionDetails: Array.from(auctionWatchers.entries()).map(([auctionId, watchers]) => ({
      auctionId,
      watchers: watchers.size
    }))
  };
  res.json(stats);
});

// ===== INICIAR SERVIDOR =====
server.listen(PORT, () => {
  console.log(`🚀 Socket Server corriendo en puerto ${PORT}`);
  console.log(`📡 WebSocket habilitado`);
});

// ===== MANEJO DE ERRORES GLOBAL =====
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});
