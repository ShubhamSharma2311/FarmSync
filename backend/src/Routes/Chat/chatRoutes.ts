import express from 'express';
import {
  createChatRoom,
  getChatRooms,
  getChatMessages,
  sendMessage,
  sendOfferMessage,
  getChatHistory
} from '../../Controllers/Chat/chatController';
import { authenticateToken, AuthRequest } from '../../middlewares/Authmiddleware';
import { upload } from '../../config/multer';

const router = express.Router();

// Chat room routes
router.post('/room/create', authenticateToken, createChatRoom);
router.get('/rooms', authenticateToken, getChatRooms);

// Message routes
router.get('/room/:chatRoomId/messages', authenticateToken, getChatMessages);
router.post('/room/:chatRoomId/message', authenticateToken, upload.single('image'), sendMessage);
router.post('/room/:chatRoomId/offer', authenticateToken, sendOfferMessage);
router.get('/room/:chatRoomId/history', authenticateToken, getChatHistory);

export default router;