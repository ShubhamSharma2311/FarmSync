import express from 'express';
import { WorkerAuthController } from '../Controllers/Worker/workerAuthController';
import { WorkerController } from '../Controllers/Worker/workerController';
import { workerAuth } from '../middlewares/workerAuthMiddleware';

const router = express.Router();

// Auth Routes
router.post('/register', WorkerAuthController.registerWorker);
router.post('/login', WorkerAuthController.loginWorker);

// Worker Features (Protected)
router.put('/update-details', workerAuth, WorkerController.updateProfile);
router.put('/toggle-availability', workerAuth, WorkerController.updateAvailability);

// For Farmers (Public)
router.get('/available', WorkerController.getAvailableWorkers);

export default router;