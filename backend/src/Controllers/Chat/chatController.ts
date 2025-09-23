import { Response } from 'express';
import { AuthRequest } from '../../middlewares/Authmiddleware';
import ChatRoom from '../../models/Chat/ChatRoom';
import Message from '../../models/Chat/Message';
import { redisClient } from '../../config/redis';
import SocketService from '../../socket/socketService';

export const createChatRoom = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { participantId, listingId } = req.body;
    const currentUserId = req.user?.userId;

    // Determine farmer and consumer based on roles or listing ownership
    let farmerId, consumerId;
    
    if (req.user?.role === 'farmer') {
      farmerId = currentUserId;
      consumerId = participantId;
    } else {
      farmerId = participantId;
      consumerId = currentUserId;
    }

    // Check if chat room already exists
    let chatRoom = await ChatRoom.findOne({
      farmerId,
      consumerId
    });

    if (!chatRoom) {
      chatRoom = new ChatRoom({
        farmerId,
        consumerId,
        listingId: listingId || null
      });
      await chatRoom.save();
    }

    await chatRoom.populate('farmerId', 'name email phone');
    await chatRoom.populate('consumerId', 'name email phone');

    res.status(201).json({
      success: true,
      message: 'Chat room created successfully',
      data: chatRoom
    });

  } catch (error) {
    console.error('Create chat room error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating chat room'
    });
  }
};

export const getChatRooms = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    
    const chatRooms = await ChatRoom.find({
      $or: [
        { farmerId: userId },
        { consumerId: userId }
      ],
      status: 'active'
    })
    .populate('farmerId', 'name email phone')
    .populate('consumerId', 'name email phone')
    .populate('listingId', 'cropName variety quantity pricePerUnit')
    .sort({ lastMessageAt: -1 });

    // Get unread message count for each chat room
    const chatRoomsWithUnread = await Promise.all(
      chatRooms.map(async (room) => {
        const unreadCount = await Message.countDocuments({
          chatRoomId: room._id,
          senderId: { $ne: userId },
          'readBy.userId': { $ne: userId }
        });

        return {
          ...room.toObject(),
          unreadCount
        };
      })
    );

    res.json({
      success: true,
      data: chatRoomsWithUnread
    });

  } catch (error) {
    console.error('Get chat rooms error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching chat rooms'
    });
  }
};

export const getChatMessages = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { chatRoomId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const userId = req.user?.userId;

    // Verify user has access to this chat room
    const chatRoom = await ChatRoom.findOne({
      _id: chatRoomId,
      $or: [
        { farmerId: userId },
        { consumerId: userId }
      ]
    });

    if (!chatRoom) {
      res.status(403).json({
        success: false,
        message: 'Access denied to this chat room'
      });
      return;
    }

    // Get messages with pagination
    const messages = await Message.find({
      chatRoomId,
      isDeleted: false
    })
    .populate('senderId', 'name email')
    .sort({ createdAt: -1 })
    .limit(Number(limit))
    .skip((Number(page) - 1) * Number(limit));

    // Mark messages as read
    await Message.updateMany(
      {
        chatRoomId,
        senderId: { $ne: userId },
        'readBy.userId': { $ne: userId }
      },
      {
        $push: {
          readBy: {
            userId,
            readAt: new Date()
          }
        }
      }
    );

    res.json({
      success: true,
      data: {
        messages: messages.reverse(), // Reverse to show oldest first
        pagination: {
          page: Number(page),
          limit: Number(limit),
          hasMore: messages.length === Number(limit)
        }
      }
    });

  } catch (error) {
    console.error('Get chat messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching chat messages'
    });
  }
};

export const sendMessage = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { chatRoomId } = req.params;
    const { message, messageType = 'text', metadata } = req.body;
    const userId = req.user?.userId;

    // Verify access to chat room
    const chatRoom = await ChatRoom.findOne({
      _id: chatRoomId,
      $or: [
        { farmerId: userId },
        { consumerId: userId }
      ]
    });

    if (!chatRoom) {
      res.status(403).json({
        success: false,
        message: 'Access denied to this chat room'
      });
      return;
    }

    // Create message
    const newMessage = new Message({
      chatRoomId,
      senderId: userId,
      message,
      messageType,
      metadata: metadata || {},
      readBy: [{
        userId,
        readAt: new Date()
      }]
    });

    await newMessage.save();
    await newMessage.populate('senderId', 'name email');

    // Update chat room last message time
    chatRoom.lastMessageAt = new Date();
    await chatRoom.save();

    // Store in Redis for real-time access
    await redisClient.lPush(`chat_${chatRoomId}`, JSON.stringify({
      id: newMessage._id,
      senderId: userId,
      senderName: req.user?.email,
      message,
      messageType,
      metadata,
      timestamp: newMessage.createdAt,
      chatRoomId
    }));

    // Emit via Socket.IO
    const socketService = SocketService.getInstance();
    
    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: newMessage
    });

  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending message'
    });
  }
};

export const sendOfferMessage = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { chatRoomId } = req.params;
    const { quantity, pricePerUnit, message: offerMessage } = req.body;
    const userId = req.user?.userId;

    const totalAmount = quantity * pricePerUnit;

    const offerData = {
      message: offerMessage || `Offer: ${quantity} units at ₹${pricePerUnit} per unit (Total: ₹${totalAmount})`,
      messageType: 'offer',
      metadata: {
        offerDetails: {
          quantity,
          pricePerUnit,
          totalAmount
        }
      }
    };

    // Create a new request object with the offer data
    const modifiedReq = {
      ...req,
      body: offerData
    } as AuthRequest;
    
    await sendMessage(modifiedReq, res);

  } catch (error) {
    console.error('Send offer message error:', error);
    res.status(500).json({
      success: false,
      message: 'Error sending offer message'
    });
  }
};

export const getChatHistory = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { chatRoomId } = req.params;
    const userId = req.user?.userId;

    // Verify access
    const chatRoom = await ChatRoom.findOne({
      _id: chatRoomId,
      $or: [
        { farmerId: userId },
        { consumerId: userId }
      ]
    });

    if (!chatRoom) {
      res.status(403).json({
        success: false,
        message: 'Access denied to this chat room'
      });
      return;
    }

    // Try to get from Redis first (recent messages)
    const redisMessages = await redisClient.lRange(`chat_${chatRoomId}`, 0, 99);
    
    if (redisMessages.length > 0) {
      const messages = redisMessages.map(msg => JSON.parse(msg)).reverse();
      res.json({
        success: true,
        data: messages,
        source: 'redis'
      });
      return;
    }

    // Fallback to database
    const messages = await Message.find({
      chatRoomId,
      isDeleted: false
    })
    .populate('senderId', 'name email')
    .sort({ createdAt: -1 })
    .limit(100);

    res.json({
      success: true,
      data: messages.reverse(),
      source: 'database'
    });

  } catch (error) {
    console.error('Get chat history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching chat history'
    });
  }
};