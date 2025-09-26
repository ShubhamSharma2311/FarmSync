import express from 'express';
import { createServer } from 'http';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import AuthRouter from './Routes/AuthRoutes';
import diseaseRoutes from './Routes/Disease/diseaseRoutes';
import MarketplaceRoutes from './Routes/Marketplace/marketplaceRoutes';
import chatRoutes from './Routes/Chat/chatRoutes';
import recommendationRoutes from './Routes/Recommendation/recommendationRoutes';
import workerRoutes from './Routes/workerRoutes';
import buyerRoutes from './Routes/buyerRoutes';
import { ConnectDB } from './db/db';
import { connectRedis } from './config/redis';
import SocketService from './socket/socketService';

// Load environment variables
dotenv.config();

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 3000;

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/auth', AuthRouter);
app.use('/api/disease', diseaseRoutes);
app.use('/api/marketplace', MarketplaceRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/recommendation', recommendationRoutes);
app.use('/api/workers', workerRoutes);
app.use('/api/buyers', buyerRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'FarmSync API is running',
    timestamp: new Date().toISOString()
  });
});

async function StartServer() {
  try {
    // Connect to MongoDB
    await ConnectDB();
    console.log('✅ Database connected successfully');

    // Connect to Redis
    await connectRedis();
    console.log('✅ Redis connected successfully');

    // Initialize Socket.IO
    const socketService = SocketService.getInstance();
    socketService.initialize(server);
    console.log('✅ Socket.IO initialized successfully');

    server.listen(PORT, () => {
      console.log(`🚀 Server is running on port ${PORT}`);
      console.log(`📱 API Health Check: http://localhost:${PORT}/api/health`);
      console.log(`💬 WebSocket Server: ws://localhost:${PORT}`);
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

StartServer();