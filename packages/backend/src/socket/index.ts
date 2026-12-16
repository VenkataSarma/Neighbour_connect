import { Server as HTTPServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import mongoose from 'mongoose';
import { verifyAccessToken } from '../utils/jwt';
import Conversation from '../models/Conversation';
import User from '../models/User';

let io: SocketIOServer;

/** A socket may only join conversations the user actually participates in. */
const isConversationParticipant = async (
  conversationId: string,
  userId: string
): Promise<boolean> => {
  if (!mongoose.isValidObjectId(conversationId)) return false;

  return Boolean(
    await Conversation.exists({
      _id: conversationId,
      participants: userId,
      isActive: true,
    })
  );
};

const parseOrigins = (value: string | undefined, fallback: string): string[] =>
  (value || fallback)
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

export const initializeSocket = (server: HTTPServer): SocketIOServer => {
  io = new SocketIOServer(server, {
    cors: {
      origin: [
        ...parseOrigins(process.env.CLIENT_URL, 'http://localhost:5173'),
        ...parseOrigins(process.env.ADMIN_URL, 'http://localhost:5174'),
      ],
      credentials: true,
    },
  });

  // Authentication middleware
  io.use(async (socket: Socket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      const decoded = verifyAccessToken(token);

      // Match the REST `protect` middleware: suspended/deactivated accounts
      // cannot keep a live socket, and the role always comes from the database.
      const user = await User.findById(decoded.userId).select('role isActive isSuspended');

      if (!user || !user.isActive || user.isSuspended) {
        return next(new Error('Authentication error: Account is not active'));
      }

      (socket as any).userId = user._id.toString();
      (socket as any).role = user.role;

      next();
    } catch (error) {
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const userId = (socket as any).userId;
    console.log(`✅ User ${userId} connected to Socket.IO`);

    // Join user's personal room
    socket.join(userId);

    // Join conversation (membership is verified before joining the room)
    socket.on('join_conversation', async (conversationId: string) => {
      if (!(await isConversationParticipant(conversationId, userId))) {
        return;
      }

      socket.join(`conversation:${conversationId}`);
      console.log(`User ${userId} joined conversation ${conversationId}`);
    });

    // Leave conversation
    socket.on('leave_conversation', (conversationId: string) => {
      socket.leave(`conversation:${conversationId}`);
      console.log(`User ${userId} left conversation ${conversationId}`);
    });

    // Messages are persisted through the REST API, which enforces membership.
    // Events below are only relayed for rooms this socket was allowed to join.

    // Typing indicator
    socket.on('typing', (data: { conversationId: string }) => {
      const room = `conversation:${data.conversationId}`;
      if (!socket.rooms.has(room)) return;
      socket.to(room).emit('user_typing', { userId });
    });

    // Stop typing indicator
    socket.on('stop_typing', (data: { conversationId: string }) => {
      const room = `conversation:${data.conversationId}`;
      if (!socket.rooms.has(room)) return;
      socket.to(room).emit('user_stopped_typing', { userId });
    });

    // Mark messages as read
    socket.on('mark_read', (data: { conversationId: string }) => {
      const room = `conversation:${data.conversationId}`;
      if (!socket.rooms.has(room)) return;
      socket.to(room).emit('messages_read', { userId });
    });

    // Disconnect
    socket.on('disconnect', () => {
      console.log(`❌ User ${userId} disconnected from Socket.IO`);
    });
  });

  console.log('✅ Socket.IO initialized');
  return io;
};

export const getIO = (): SocketIOServer => {
  if (!io) {
    throw new Error('Socket.IO not initialized');
  }
  return io;
};

// Helper functions to emit events
export const emitToUser = (userId: string, event: string, data: any) => {
  if (io) {
    io.to(userId).emit(event, data);
  }
};

export const emitToConversation = (conversationId: string, event: string, data: any) => {
  if (io) {
    io.to(`conversation:${conversationId}`).emit(event, data);
  }
};
