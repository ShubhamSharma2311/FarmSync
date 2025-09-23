import express from 'express';
import { 
  createYieldListing, 
  getYieldListings,
  viewYieldListing,
  getMSPData,
  getBulkMSPData,
  updateMSPData,
  getMSPStatus,
  getFarmerListings,
  updateYieldListing,
  incrementContactCount,
  startChatWithFarmer,
  getBuyerChats,
  testGovernmentAPIs
} from '../../Controllers/Marketplace/marketplaceController';
import { upload } from '../../config/multer';
import { authenticateToken, AuthRequest } from '../../middlewares/Authmiddleware';

const router = express.Router();

// Marketplace routes
router.post('/yield/create', authenticateToken, upload.array('images', 3), createYieldListing);
router.get('/yield/listings', authenticateToken, getYieldListings);
router.get('/yield/:id', authenticateToken, viewYieldListing);
router.get('/yield/farmer', authenticateToken, getFarmerListings);
router.put('/yield/:id', authenticateToken, updateYieldListing);
router.post('/yield/:id/contact', authenticateToken, incrementContactCount);

// Chat integration routes - Simple "Contact Farmer" functionality  
router.post('/yield/:id/chat', authenticateToken, startChatWithFarmer);
router.get('/my-chats', authenticateToken, getBuyerChats); // Works for both buyers and farmers

// MSP data routes  
router.get('/msp/status', getMSPStatus);
router.get('/msp', authenticateToken, getMSPData);
router.get('/msp/bulk', authenticateToken, getBulkMSPData);
router.get('/msp/crop/:cropName', authenticateToken, getMSPData);
router.post('/msp/update', authenticateToken, updateMSPData);

// Government API testing routes
router.get('/test-gov-apis', authenticateToken, testGovernmentAPIs);

export default router;