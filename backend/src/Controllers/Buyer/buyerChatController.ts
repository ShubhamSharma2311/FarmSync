import { Request, Response } from 'express';
import ChatRoom from '../../models/Chat/ChatRoom';

interface BuyerAuthRequest extends Request {
  buyer?: {
    buyerId: string;
    email: string;
  };
}

export class BuyerChatController {
  
  // Initiate Chat with Farmer
  static startChatWithFarmer = async (req: BuyerAuthRequest, res: Response) => {
    try {
      const { farmerId, productId } = req.body;
      const buyerId = req.buyer?.buyerId;

      if (!farmerId) {
        return res.status(400).json({
          success: false,
          message: 'Farmer ID is required'
        });
      }

      // Check if chat room already exists
      let chatRoom = await ChatRoom.findOne({
        farmerId,
        consumerId: buyerId
      });

      if (!chatRoom) {
        chatRoom = new ChatRoom({
          farmerId,
          consumerId: buyerId,
          listingId: productId || null
        });
        await chatRoom.save();
      }

      await chatRoom.populate('farmerId', 'fullName email contactNumber');

      res.json({
        success: true,
        message: 'Chat initiated successfully',
        data: {
          chatRoomId: chatRoom._id,
          farmerId: chatRoom.farmerId,
          productId: productId || null
        }
      });

    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Failed to initiate chat',
        error: error.message
      });
    }
  };

  // Get Buyer's Chat Rooms
  static getBuyerChats = async (req: BuyerAuthRequest, res: Response) => {
    try {
      const buyerId = req.buyer?.buyerId;

      const chatRooms = await ChatRoom.find({
        consumerId: buyerId,
        status: 'active'
      })
      .populate('farmerId', 'fullName email contactNumber')
      .populate('listingId', 'cropName variety quantity pricePerUnit')
      .sort({ lastMessageAt: -1 });

      res.json({
        success: true,
        message: 'Chat rooms retrieved successfully',
        data: chatRooms
      });

    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Failed to get chat rooms',
        error: error.message
      });
    }
  };
}