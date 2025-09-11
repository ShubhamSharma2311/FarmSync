import express from 'express';
import { register, login } from '../Controllers/farmerAuthController';
const router = express.Router();

router.post('/register' , register);
router.post('/login' , login);

export default router;