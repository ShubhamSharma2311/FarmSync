import { Response } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../../middlewares/Authmiddleware';
import YieldListing from '../../models/Marketplace/YieldListing';
import MSPData from '../../models/Marketplace/MSPData';
import { redisClient } from '../../config/redis';
import MSPService from '../../services/mspService';

export const createYieldListing = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const farmerId = req.user?.userId;
    const listingData = {
      ...req.body,
      farmerId
    };

    const yieldListing = new YieldListing(listingData);
    await yieldListing.save();

    res.status(201).json({
      success: true,
      message: 'Yield listing created successfully',
      data: yieldListing
    });

  } catch (error) {
    console.error('Create yield listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating yield listing',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
};

export const getYieldListings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      crop, 
      state,
      district,
      minPrice, 
      maxPrice, 
      quality,
      organic,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const userId = req.user?.userId;
    console.log(`📋 Fetching yield listings with filters:`, { crop, state, district, minPrice, maxPrice, quality, organic });

    const filter: any = { status: 'available' };
    
    // Crop filter
    if (crop) {
      filter.cropName = new RegExp(crop as string, 'i');
    }
    
    // Location filters
    if (state) {
      filter['location.state'] = new RegExp(state as string, 'i');
    }
    if (district) {
      filter['location.district'] = new RegExp(district as string, 'i');
    }
    
    // Price range filter
    if (minPrice || maxPrice) {
      filter.pricePerUnit = {};
      if (minPrice) filter.pricePerUnit.$gte = Number(minPrice);
      if (maxPrice) filter.pricePerUnit.$lte = Number(maxPrice);
    }
    
    // Quality filters
    if (quality) filter.quality = quality;
    if (organic === 'true') filter.organicCertified = true;

    // Sorting
    const sort: any = {};
    if (sortBy === 'price') {
      sort.pricePerUnit = sortOrder === 'asc' ? 1 : -1;
    } else if (sortBy === 'quantity') {
      sort.quantity = sortOrder === 'asc' ? 1 : -1;
    } else {
      sort.createdAt = sortOrder === 'asc' ? 1 : -1;
    }

    const listings = await YieldListing.find(filter)
      .populate('farmerId', 'name phone email location')
      .sort(sort)
      .limit(Number(limit))
      .skip((Number(page) - 1) * Number(limit));

    const total = await YieldListing.countDocuments(filter);

    // Enhance listings with chat availability info for buyers
    const enhancedListings = await Promise.all(listings.map(async (listing) => {
      const listingObj = listing.toObject();
      
      // Check if current user already has a chat with this farmer
      let existingChatRoom = null;
      if (userId && listing.farmerId._id.toString() !== userId) {
        try {
          const { default: ChatRoom } = await import('../../models/Chat/ChatRoom');
          existingChatRoom = await ChatRoom.findOne({
            farmerId: listing.farmerId._id,
            consumerId: userId
          });
        } catch (err) {
          // Chat functionality not critical for listing display
        }
      }

      return {
        ...listingObj,
        // Add chat info for UI
        chatInfo: {
          canContact: listing.farmerId._id.toString() !== userId, // Can't contact yourself
          hasExistingChat: !!existingChatRoom,
          chatRoomId: existingChatRoom?._id || null
        },
        // Farmer info for contact (farmerId is populated)
        farmerContact: {
          name: (listing.farmerId as any).name,
          phone: (listing.farmerId as any).phone,
          location: (listing.farmerId as any).location
        }
      };
    }));

    console.log(`✅ Found ${listings.length} listings out of ${total} total`);

    res.json({
      success: true,
      data: {
        listings: enhancedListings,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          pages: Math.ceil(total / Number(limit))
        },
        filters: {
          crop, state, district, minPrice, maxPrice, quality, organic
        }
      },
      message: `Found ${enhancedListings.length} fresh crop listings. Click "Contact Farmer" to start chatting about any deal!`
    });

  } catch (error) {
    console.error('❌ Get yield listings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching yield listings',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};

export const getMSPData = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    // Get crop from URL params (for /crop/:cropName route) or query params (for general route)
    const cropFromParams = req.params.cropName;
    const { crop, state, season } = req.query;
    const targetCrop = cropFromParams || crop;
    
    // Use MSP service to get real government data
    const mspService = MSPService.getInstance();
    const mspData = await mspService.getMSPData(
      targetCrop as string, 
      state as string, 
      season as string
    );

    // Determine data source and message
    let message = targetCrop 
      ? `Found ${mspData.length} MSP records for ${targetCrop} from Government API`
      : `Found ${mspData.length} MSP records from Government API`;
    let dataInfo = '';
    
    if (mspData.length > 0) {
      const firstRecord = mspData[0];
      if (firstRecord.source === 'ogd_msp') {
        message = targetCrop 
          ? `Found ${mspData.length} government procurement records for ${targetCrop} from OGD (data.gov.in)`
          : `Found ${mspData.length} government procurement records from OGD (data.gov.in)`;
        dataInfo = 'Real government data showing MSP procurement quantities by crop and year from official operations.';
      }
      if (firstRecord.source === 'ogd_msp_2023_24') {
        message = targetCrop 
          ? `Found ${mspData.length} MSP price records for ${targetCrop} (2023-24 season)`
          : `Found ${mspData.length} MSP price records (2023-24 season)`;
        dataInfo = 'Real MSP prices from Government of India for 2023-24 season.';
      }
    }

    res.json({
      success: true,
      data: mspData,
      message,
      dataInfo,
      filters: { crop, state, season },
      source: mspData.length > 0 ? mspData[0].source || 'government_api' : 'no_data',
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Get MSP data error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching MSP data from Government API',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};

export const getBulkMSPData = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('🚀 Bulk MSP data request - fetching comprehensive dataset...');
    
    const mspService = MSPService.getInstance();
    const bulkData = await mspService.getBulkMSPData();
    
    // Group data by different categories for better insights
    const stats = {
      totalRecords: bulkData.length,
      uniqueCrops: [...new Set(bulkData.map(d => d.cropName))].length,
      uniqueStates: [...new Set(bulkData.map(d => d.state))].length,
      avgMSPPrice: Math.round(bulkData.reduce((sum, d) => sum + (d.mspPrice || 0), 0) / bulkData.length),
      cropBreakdown: bulkData.reduce((acc, d) => {
        acc[d.cropName] = (acc[d.cropName] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      stateBreakdown: bulkData.reduce((acc, d) => {
        acc[d.state] = (acc[d.state] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
    };

    res.json({
      success: true,
      data: bulkData,
      statistics: stats,
      message: `Retrieved comprehensive MSP dataset with ${bulkData.length} records`,
      source: 'comprehensive_government_sources',
      timestamp: new Date().toISOString(),
      dataInfo: {
        crops: Object.keys(stats.cropBreakdown).sort(),
        states: Object.keys(stats.stateBreakdown).sort(),
        priceRange: {
          min: Math.min(...bulkData.map(d => d.mspPrice || 0)),
          max: Math.max(...bulkData.map(d => d.mspPrice || 0)),
          avg: stats.avgMSPPrice
        }
      }
    });

  } catch (error) {
    console.error('❌ Get bulk MSP data error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching bulk MSP data',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};

export const updateMSPData = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('🔄 Manual MSP data update requested from Government API');
    
    // Use MSP service to update database with fresh government data
    const mspService = MSPService.getInstance();
    const result = await mspService.updateMSPDatabase();
    
    res.json({
      success: true,
      message: 'MSP data updated successfully from Government API',
      data: {
        updated: result.updated,
        errors: result.errors,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ Update MSP data error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating MSP data from Government API',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};

// Get MSP service health status
export const getMSPStatus = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('🔍 Checking MSP service status...');
    
    const mspService = MSPService.getInstance();
    const status = await mspService.testGovernmentAPIConnectivity();
    
    res.json({
      success: true,
      message: 'MSP service status retrieved',
      status: status.status,
      details: status.details,
      timestamp: new Date().toISOString()
    });
    
  } catch (error: any) {
    console.error('MSP status check error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check MSP service status',
      error: error.message
    });
  }
};

// Removed updateMSPData and getCropPriceTrends for simplicity

export const getFarmerListings = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const farmerId = req.user?.userId;
    
    const listings = await YieldListing.find({ farmerId })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: listings
    });

  } catch (error) {
    console.error('Get farmer listings error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching farmer listings'
    });
  }
};

export const updateYieldListing = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const farmerId = req.user?.userId;

    const listing = await YieldListing.findOne({ _id: id, farmerId });
    
    if (!listing) {
      res.status(404).json({
        success: false,
        message: 'Yield listing not found or access denied'
      });
      return;
    }

    Object.assign(listing, req.body);
    await listing.save();

    res.json({
      success: true,
      message: 'Yield listing updated successfully',
      data: listing
    });

  } catch (error) {
    console.error('Update yield listing error:', error);
    res.status(500).json({
      success: false,
      message: 'Error updating yield listing'
    });
  }
};

export const viewYieldListing = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    console.log(`👀 User ${userId} viewing listing ${id}`);

    const listing = await YieldListing.findById(id)
      .populate('farmerId', 'name phone email location');

    if (!listing) {
      res.status(404).json({
        success: false,
        message: 'Yield listing not found'
      });
      return;
    }

    // Increment view count (only if not the owner)
    if (listing.farmerId.toString() !== userId) {
      listing.views += 1;
      await listing.save();
    }

    res.json({
      success: true,
      data: listing
    });

  } catch (error) {
    console.error('❌ Get yield listing details error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching listing details',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};

export const incrementContactCount = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.userId;

    console.log(`📞 User ${userId} contacted farmer for listing ${id}`);

    const listing = await YieldListing.findById(id);

    if (!listing) {
      res.status(404).json({
        success: false,
        message: 'Yield listing not found'
      });
      return;
    }

    // Increment contact count (only if not the owner)
    if (listing.farmerId.toString() !== userId) {
      listing.contactCount += 1;
      await listing.save();
    }

    res.json({
      success: true,
      message: 'Contact recorded successfully'
    });

  } catch (error) {
    console.error('❌ Increment contact count error:', error);
    res.status(500).json({
      success: false,
      message: 'Error recording contact',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};

// Start chat with farmer - SECURE: Direct integration for "Contact Farmer" button
export const startChatWithFarmer = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id: listingId } = req.params;
    const consumerId = req.user?.userId;

    console.log(`💬 SECURE: User ${consumerId} wants to chat about listing ${listingId}`);

    // SECURITY: Verify the listing exists and is available
    const listing = await YieldListing.findById(listingId)
      .populate('farmerId', 'name phone email');

    if (!listing) {
      res.status(404).json({
        success: false,
        message: 'Crop listing not found or no longer available'
      });
      return;
    }

    // SECURITY: Verify listing is still available for contact
    if (listing.status !== 'available') {
      res.status(400).json({
        success: false,
        message: `This crop listing is ${listing.status} and not available for contact`
      });
      return;
    }

    const farmerId = listing.farmerId._id;

    // SECURITY: Prevent self-contact (user cannot chat with their own listings)
    if (farmerId.toString() === consumerId) {
      res.status(400).json({
        success: false,
        message: 'You cannot start a chat about your own crop listing'
      });
      return;
    }

    console.log(`🔒 VERIFIED: User ${consumerId} can contact farmer ${farmerId} about listing ${listingId}`);

    // Import ChatRoom model dynamically to avoid circular dependencies
    const { default: ChatRoom } = await import('../../models/Chat/ChatRoom');

    // Check if chat room already exists between this SPECIFIC farmer and consumer
    let chatRoom = await ChatRoom.findOne({
      farmerId: farmerId,
      consumerId: consumerId,
      status: 'active'  // Only active chat rooms
    });

    let isNewChat = false;
    // Create new chat room if doesn't exist
    if (!chatRoom) {
      chatRoom = new ChatRoom({
        farmerId: farmerId,
        consumerId: consumerId,
        listingId: new mongoose.Types.ObjectId(listingId),
        status: 'active'
      });
      await chatRoom.save();
      isNewChat = true;
      console.log(`✅ NEW SECURE chat room created: ${chatRoom._id} between consumer ${consumerId} and farmer ${farmerId}`);
    } else {
      // Update existing chat room with current listing if it's different
      if (chatRoom.listingId?.toString() !== listingId) {
        chatRoom.listingId = new mongoose.Types.ObjectId(listingId);
        await chatRoom.save();
        console.log(`🔄 Updated existing chat room with new listing context`);
      }
    }

    // Send auto-generated message about the crop interest (only for new chats)
    let introMessage = null;
    if (isNewChat) {
      const { default: Message } = await import('../../models/Chat/Message');
      
      introMessage = new Message({
        chatRoomId: chatRoom._id,
        senderId: consumerId,
        messageType: 'text',
        message: `Hi! I'm interested in your ${listing.cropName}${listing.variety ? ` (${listing.variety})` : ''} - ${listing.quantity} units at ₹${listing.pricePerUnit}/unit. Could you provide more details?`,
        readBy: [{
          userId: consumerId,
          readAt: new Date()
        }],
        metadata: {
          listingReference: {
            listingId: listingId,
            cropName: listing.cropName,
            variety: listing.variety,
            quantity: listing.quantity,
            pricePerUnit: listing.pricePerUnit
          },
          systemGenerated: true
        }
      });

      await introMessage.save();
      console.log(`📝 Auto-generated intro message created for new chat`);
    }

    // Update chat room's last message timestamp
    chatRoom.lastMessageAt = new Date();
    await chatRoom.save();

    // ANALYTICS: Increment contact count for listing (only if new contact)
    if (isNewChat && listing.farmerId._id.toString() !== consumerId) {
      listing.contactCount += 1;
      await listing.save();
      console.log(`📊 Contact count incremented for listing ${listingId}`);
    }

    // Populate the chat room for response (SECURE: only show relevant info)
    const populatedChatRoom = await ChatRoom.findById(chatRoom._id)
      .populate('farmerId', 'name phone email')
      .populate('consumerId', 'name phone email')
      .populate('listingId', 'cropName variety quantity pricePerUnit location');

    res.status(isNewChat ? 201 : 200).json({
      success: true,
      message: isNewChat 
        ? 'Chat started successfully! You can now discuss the crop details with the farmer.'
        : 'Existing chat reopened with updated crop context.',
      isNewChat: isNewChat,
      data: {
        chatRoomId: populatedChatRoom?._id,
        chatRoom: {
          id: populatedChatRoom?._id,
          status: populatedChatRoom?.status,
          lastMessageAt: populatedChatRoom?.lastMessageAt
        },
        initialMessage: introMessage,
        farmerInfo: {
          id: farmerId,
          name: (listing.farmerId as any).name,
          phone: (listing.farmerId as any).phone
        },
        cropInfo: {
          listingId: listingId,
          cropName: listing.cropName,
          variety: listing.variety,
          quantity: listing.quantity,
          pricePerUnit: listing.pricePerUnit,
          location: listing.location,
          status: listing.status
        },
        privacy: "✅ This is a private conversation between you and the farmer only"
      },
      nextStep: "You can now send messages to discuss crop details, pricing, and delivery terms."
    });

  } catch (error) {
    console.error('❌ SECURE chat creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error starting secure chat with farmer',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};

// Get buyer's chat history with farmers - STRICT PRIVACY: Only their own chats
export const getBuyerChats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;

    console.log(`📋 Getting PRIVATE chat history for user ${userId} - only their conversations`);

    // Import models dynamically
    const { default: ChatRoom } = await import('../../models/Chat/ChatRoom');
    const { default: Message } = await import('../../models/Chat/Message');

    // SECURITY: Only get chat rooms where THIS user is a participant
    // Either as consumer (buyer) OR as farmer - but ONLY their own chats
    const chatRooms = await ChatRoom.find({ 
      $or: [
        { consumerId: userId },  // User is the buyer
        { farmerId: userId }     // User is the farmer
      ],
      status: 'active'
    })
    .populate('farmerId', 'name phone email')
    .populate('consumerId', 'name phone email') 
    .populate('listingId', 'cropName variety quantity pricePerUnit location images')
    .sort({ lastMessageAt: -1 });

    console.log(`🔒 Found ${chatRooms.length} private chat rooms for user ${userId}`);

    // Get last message for each chat room - only messages they have access to
    const chatRoomsWithLastMessage = await Promise.all(
      chatRooms.map(async (chatRoom) => {
        // SECURITY: Only fetch messages from chats they participate in
        const lastMessage = await Message.findOne({ 
          chatRoomId: chatRoom._id,
          isDeleted: false
        })
        .sort({ createdAt: -1 })
        .limit(1);

        // Count unread messages for this specific user only
        const unreadCount = await Message.countDocuments({
          chatRoomId: chatRoom._id,
          senderId: { $ne: userId },
          'readBy.userId': { $ne: userId },
          isDeleted: false
        });

        // Determine who the other person is in this conversation
        const otherParticipant = chatRoom.farmerId._id.toString() === userId 
          ? chatRoom.consumerId 
          : chatRoom.farmerId;

        const userRole = chatRoom.consumerId._id.toString() === userId ? 'buyer' : 'farmer';

        return {
          chatRoomId: chatRoom._id,
          userRole: userRole,
          otherParticipant: {
            id: otherParticipant._id,
            name: (otherParticipant as any).name,
            phone: (otherParticipant as any).phone,
            email: (otherParticipant as any).email
          },
          cropInfo: chatRoom.listingId ? {
            cropName: (chatRoom.listingId as any).cropName,
            variety: (chatRoom.listingId as any).variety,
            quantity: (chatRoom.listingId as any).quantity,
            pricePerUnit: (chatRoom.listingId as any).pricePerUnit,
            location: (chatRoom.listingId as any).location
          } : null,
          lastMessage: lastMessage ? {
            content: lastMessage.message,
            messageType: lastMessage.messageType,
            createdAt: lastMessage.createdAt,
            senderId: lastMessage.senderId,
            isFromMe: lastMessage.senderId.toString() === userId
          } : null,
          unreadCount: unreadCount,
          lastActivity: chatRoom.lastMessageAt,
          status: chatRoom.status
        };
      })
    );

    console.log(`✅ Returning ${chatRoomsWithLastMessage.length} SECURE chat conversations for user`);

    res.json({
      success: true,
      data: chatRoomsWithLastMessage,
      message: `Your ${chatRoomsWithLastMessage.length} private conversations`,
      privacy: "✅ You can only see chats you are participating in",
      totalChats: chatRoomsWithLastMessage.length,
      activeChats: chatRoomsWithLastMessage.filter(chat => chat.unreadCount > 0).length,
      buyerChats: chatRoomsWithLastMessage.filter(chat => chat.userRole === 'buyer').length,
      farmerChats: chatRoomsWithLastMessage.filter(chat => chat.userRole === 'farmer').length
    });

  } catch (error) {
    console.error('❌ Get user chats error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching your private chats',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};

// Test Government API Connectivity
export const testGovernmentAPIs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    console.log('🔍 Testing Government API Connectivity...');
    
    const mspService = MSPService.getInstance();
    const connectivityTest = await mspService.testGovernmentAPIConnectivity();
    
    res.json({
      success: true,
      message: 'Government API connectivity test completed',
      data: connectivityTest,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Government API test error:', error);
    res.status(500).json({
      success: false,
      message: 'Error testing government APIs',
      error: process.env.NODE_ENV === 'development' ? (error as Error).message : undefined
    });
  }
};