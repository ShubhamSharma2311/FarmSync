import express from 'express';
import { detectCropDisease, getDiseaseHistory } from '../../Controllers/Disease/diseaseController';
import { upload } from '../../config/multer';
import { authenticateToken, AuthRequest } from '../../middlewares/Authmiddleware';

const router = express.Router();

// Disease detection route with image upload
router.post('/detect', authenticateToken, upload.single('crop_image'), detectCropDisease);

// Get farmer's disease detection history
router.get('/history/:farmerId', authenticateToken, getDiseaseHistory);

export default router;