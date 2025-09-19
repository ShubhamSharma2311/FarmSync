import express from 'express';
import { 
  createYieldListing, 
  getYieldListings, 
  getMSPData,
  getFarmerListings,
  updateYieldListing
} from '../../Controllers/Marketplace/marketplaceController';
import { upload } from '../../config/multer';
import { authenticateToken, AuthRequest } from '../../middlewares/Authmiddleware';

const router = express.Router();

// Simplified marketplace routes
router.post('/yield/create', authenticateToken, upload.array('images', 3), createYieldListing);
router.get('/yield/listings', authenticateToken, getYieldListings);
router.get('/yield/farmer', authenticateToken, getFarmerListings);
router.put('/yield/:id', authenticateToken, updateYieldListing);

// Basic MSP data for price reference
router.get('/msp', authenticateToken, getMSPData);

export default router;