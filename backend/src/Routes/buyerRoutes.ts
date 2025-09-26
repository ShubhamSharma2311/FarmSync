import express from 'express';
import { BuyerAuthController } from '../Controllers/Buyer/buyerAuthController';
import { BuyerController } from '../Controllers/Buyer/buyerController';
import { BuyerChatController } from '../Controllers/Buyer/buyerChatController';
import { buyerAuth } from '../middlewares/buyerAuthMiddleware';

const router = express.Router();

// Auth Routes
router.post('/register', BuyerAuthController.registerBuyer);
router.post('/login', BuyerAuthController.loginBuyer);

// Profile Routes (Protected)
router.put('/profile', buyerAuth, BuyerController.updateProfile);

// Product Browsing Routes (Public and Protected)
router.get('/products', BuyerController.getAvailableProducts); // Public - anyone can browse
router.get('/products/search', BuyerController.searchProducts); // Public - search products
router.get('/products/:productId', BuyerController.getProductDetails); // Public - view product details

// Chat Routes (Protected)
router.post('/chat/start', buyerAuth, BuyerChatController.startChatWithFarmer); // Start chat with farmer
router.get('/chats', buyerAuth, BuyerChatController.getBuyerChats); // Get buyer's chat rooms

export default router;