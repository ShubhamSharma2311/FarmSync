import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import jwt from 'jsonwebtoken';
import { redisClient } from '../config/redis';

interface SocketUser {
  userId: string;
  email: string;
  role: 'farmer' | 'consumer' | 'worker';
  socketId: string;
}

class SocketService {
  private static instance: SocketService;
  private io: SocketIOServer | null = null;
  private connectedUsers: Map<string, SocketUser> = new Map();

  constructor() {
    // Simplified socket service without MSP service dependency
  }

  static getInstance(): SocketService {
    if (!SocketService.instance) {
      SocketService.instance = new SocketService();
    }
    return SocketService.instance;
  }

  initialize(server: HTTPServer): void {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:3000',
        methods: ['GET', 'POST'],
        credentials: true
      }
    });

    this.setupEventHandlers();
    console.log('✅ Socket.IO initialized successfully');
  }

  private setupEventHandlers(): void {
    if (!this.io) return;

    this.io.use(this.authenticateSocket);

    this.io.on('connection', (socket) => {
      console.log('🔗 User connected:', socket.id);

      // Handle user registration
      socket.on('register_user', (userData) => {
        this.registerUser(socket, userData);
      });

      // Handle MSP subscription
      socket.on('subscribe_msp', (data) => {
        this.handleMSPSubscription(socket, data);
      });

      // Handle chat events
      socket.on('join_chat', (data) => {
        this.handleJoinChat(socket, data);
      });

      socket.on('send_message', (data) => {
        this.handleSendMessage(socket, data);
      });

      // Handle typing indicators
      socket.on('typing_start', (data) => {
        this.handleTypingStart(socket, data);
      });

      socket.on('typing_stop', (data) => {
        this.handleTypingStop(socket, data);
      });

      // Handle message status updates
      socket.on('message_delivered', (data) => {
        this.handleMessageDelivered(socket, data);
      });

      socket.on('message_read', (data) => {
        this.handleMessageRead(socket, data);
      });

      // Handle marketplace events
      socket.on('new_listing', (data) => {
        this.handleNewListing(socket, data);
      });

      socket.on('listing_interest', (data) => {
        this.handleListingInterest(socket, data);
      });

      // Handle disconnection
      socket.on('disconnect', () => {
        this.handleDisconnect(socket);
      });
    });
  }

  private async authenticateSocket(socket: any, next: any): Promise<void> {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization;
      
      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET || '') as any;
      socket.userId = decoded.userId;
      socket.email = decoded.email;
      socket.role = decoded.role;
      
      next();
    } catch (error) {
      next(new Error('Invalid authentication token'));
    }
  }

  private registerUser(socket: any, userData: any): void {
    const user: SocketUser = {
      userId: socket.userId,
      email: socket.email,
      role: socket.role,
      socketId: socket.id
    };

    this.connectedUsers.set(socket.id, user);
    
    // Join role-based rooms
    socket.join(`role_${user.role}`);
    socket.join(`user_${user.userId}`);

    console.log(`👤 User registered: ${user.email} (${user.role})`);

    // Send initial MSP data if farmer or consumer
    if (user.role === 'farmer' || user.role === 'consumer') {
      this.sendInitialMSPData(socket);
    }
  }

  private async sendInitialMSPData(socket: any): Promise<void> {
    try {
      // Send basic MSP data for demo
      const basicMSPData = [
        { cropName: 'wheat', mspPrice: 2015, marketPrice: 2100, unit: 'quintal' },
        { cropName: 'rice', mspPrice: 1940, marketPrice: 2050, unit: 'quintal' },
        { cropName: 'cotton', mspPrice: 5726, marketPrice: 5900, unit: 'quintal' }
      ];
      
      socket.emit('msp_data', {
        type: 'initial',
        data: basicMSPData,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error sending initial MSP data:', error);
    }
  }

  private handleMSPSubscription(socket: any, data: any): void {
    const { crops, states, districts } = data;

    // Create subscription key
    const subscriptionKey = `msp_${crops?.join('_') || 'all'}_${states?.join('_') || 'all'}`;
    socket.join(subscriptionKey);

    console.log(`📊 User subscribed to MSP updates: ${subscriptionKey}`);
  }

  private handleJoinChat(socket: any, data: any): void {
    const { chatRoomId, participantId } = data;
    const roomId = `chat_${chatRoomId}`;
    
    socket.join(roomId);
    
    // Notify other participants
    socket.to(roomId).emit('user_joined_chat', {
      userId: socket.userId,
      email: socket.email,
      timestamp: new Date().toISOString()
    });

    console.log(`💬 User joined chat room: ${roomId}`);
  }

  private async handleSendMessage(socket: any, data: any): Promise<void> {
    try {
      const { chatRoomId, message, messageType = 'text' } = data;
      const roomId = `chat_${chatRoomId}`;

      const messageData = {
        id: Date.now().toString(),
        senderId: socket.userId,
        senderEmail: socket.email,
        message,
        messageType,
        timestamp: new Date().toISOString(),
        chatRoomId
      };

      // Store message in Redis
      await redisClient.lPush(`chat_${chatRoomId}`, JSON.stringify(messageData));
      await redisClient.expire(`chat_${chatRoomId}`, 86400 * 30); // Keep for 30 days

      // Send to all participants in the room
      this.io?.to(roomId).emit('new_message', messageData);

      console.log(`💬 Message sent in room ${roomId}`);

    } catch (error) {
      console.error('Error handling send message:', error);
      socket.emit('message_error', { error: 'Failed to send message' });
    }
  }

  private handleNewListing(socket: any, data: any): void {
    const { listing } = data;
    
    // Notify all consumers about new listing
    this.io?.to('role_consumer').emit('new_crop_listing', {
      listing,
      farmerId: socket.userId,
      timestamp: new Date().toISOString()
    });

    console.log(`📦 New listing broadcasted: ${listing.cropName}`);
  }

  private handleListingInterest(socket: any, data: any): void {
    const { listingId, farmerId, message } = data;
    
    // Send notification to specific farmer
    this.io?.to(`user_${farmerId}`).emit('buyer_interest', {
      listingId,
      buyerId: socket.userId,
      buyerEmail: socket.email,
      message,
      timestamp: new Date().toISOString()
    });

    console.log(`🤝 Buyer interest sent to farmer: ${farmerId}`);
  }

  private handleTypingStart(socket: any, data: any): void {
    const { chatRoomId } = data;
    const roomId = `chat_${chatRoomId}`;
    
    socket.to(roomId).emit('user_typing', {
      userId: socket.userId,
      email: socket.email,
      isTyping: true,
      chatRoomId
    });
  }

  private handleTypingStop(socket: any, data: any): void {
    const { chatRoomId } = data;
    const roomId = `chat_${chatRoomId}`;
    
    socket.to(roomId).emit('user_typing', {
      userId: socket.userId,
      email: socket.email,
      isTyping: false,
      chatRoomId
    });
  }

  private handleMessageDelivered(socket: any, data: any): void {
    const { messageId, chatRoomId } = data;
    const roomId = `chat_${chatRoomId}`;
    
    socket.to(roomId).emit('message_status', {
      messageId,
      status: 'delivered',
      userId: socket.userId,
      timestamp: new Date().toISOString()
    });
  }

  private handleMessageRead(socket: any, data: any): void {
    const { messageId, chatRoomId } = data;
    const roomId = `chat_${chatRoomId}`;
    
    socket.to(roomId).emit('message_status', {
      messageId,
      status: 'read',
      userId: socket.userId,
      timestamp: new Date().toISOString()
    });
  }

  private handleDisconnect(socket: any): void {
    const user = this.connectedUsers.get(socket.id);
    if (user) {
      this.connectedUsers.delete(socket.id);
      console.log(`👋 User disconnected: ${user.email}`);
    }
  }

  // Public methods for broadcasting updates
  public async broadcastMSPUpdate(cropName?: string, state?: string): Promise<void> {
    if (!this.io) return;

    try {
      // Send simplified MSP update for demo
      const basicUpdate = {
        cropName: cropName || 'general',
        mspPrice: Math.floor(Math.random() * 1000) + 2000, // Random demo data
        marketPrice: Math.floor(Math.random() * 1000) + 2100,
        timestamp: new Date().toISOString()
      };
      
      // Broadcast to all subscribed users
      const subscriptionKey = `msp_${cropName || 'all'}_${state || 'all'}`;
      
      this.io.to(subscriptionKey).emit('msp_update', {
        type: 'update',
        cropName,
        state,
        data: basicUpdate,
        timestamp: new Date().toISOString()
      });

      // Also broadcast to all farmers and consumers
      this.io.to('role_farmer').emit('msp_update', {
        type: 'update',
        cropName,
        state,
        data: basicUpdate,
        timestamp: new Date().toISOString()
      });

      this.io.to('role_consumer').emit('msp_update', {
        type: 'update',
        cropName,
        state,
        data: basicUpdate,
        timestamp: new Date().toISOString()
      });

      console.log(`📊 MSP update broadcasted for ${cropName || 'all crops'} in ${state || 'all states'}`);

    } catch (error) {
      console.error('Error broadcasting MSP update:', error);
    }
  }

  public broadcastSystemNotification(message: string, targetRole?: string): void {
    if (!this.io) return;

    const notification = {
      type: 'system',
      message,
      timestamp: new Date().toISOString()
    };

    if (targetRole) {
      this.io.to(`role_${targetRole}`).emit('system_notification', notification);
    } else {
      this.io.emit('system_notification', notification);
    }

    console.log(`📢 System notification sent: ${message}`);
  }

  public getConnectedUsersCount(): number {
    return this.connectedUsers.size;
  }

  public getConnectedUsersByRole(role: string): SocketUser[] {
    return Array.from(this.connectedUsers.values()).filter(user => user.role === role);
  }

  // Send message to specific user
  public sendMessageToUser(userId: string, event: string, data: any): void {
    if (!this.io) return;
    
    this.io.to(`user_${userId}`).emit(event, data);
  }

  // Send notification to specific user
  public sendNotificationToUser(userId: string, notification: any): void {
    if (!this.io) return;
    
    this.io.to(`user_${userId}`).emit('notification', notification);
  }

  // Broadcast to specific chat room
  public sendToChatRoom(chatRoomId: string, event: string, data: any): void {
    if (!this.io) return;
    
    this.io.to(`chat_${chatRoomId}`).emit(event, data);
  }
}

export default SocketService;