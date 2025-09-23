import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Worker from '../../models/WorkerModel';

interface WorkerAuthRequest extends Request {
  worker?: {
    workerId: string;
    email: string;
  };
}

export class WorkerAuthController {
  
  // Worker Registration
  static registerWorker = async (req: Request, res: Response) => {
    try {
      const { email, password, contactNumber } = req.body;

      if (!email || !password || !contactNumber) {
        return res.status(400).json({
          success: false,
          message: 'Email, password, and contact number are required'
        });
      }

      // Check if worker exists
      const existingWorker = await Worker.findOne({ email });
      if (existingWorker) {
        return res.status(400).json({
          success: false,
          message: 'Worker already exists'
        });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create worker
      const newWorker = new Worker({
        email,
        password: hashedPassword,
        contactNumber
      });

      await newWorker.save();

      // Generate token
      const token = jwt.sign(
        { workerId: newWorker._id, email: newWorker.email },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: '30d' }
      );

      res.status(201).json({
        success: true,
        message: 'Worker registered successfully',
        data: {
          workerId: newWorker._id,
          email: newWorker.email,
          token
        }
      });

    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Registration failed',
        error: error.message
      });
    }
  };

  // Worker Login
  static loginWorker = async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Email and password required'
        });
      }

      // Find worker
      const worker = await Worker.findOne({ email });
      if (!worker) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
      }

      // Check password
      const isMatch = await bcrypt.compare(password, worker.password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
      }

      // Generate token
      const token = jwt.sign(
        { workerId: worker._id, email: worker.email },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: '30d' }
      );

      res.json({
        success: true,
        message: 'Login successful',
        data: {
          workerId: worker._id,
          email: worker.email,
          fullName: worker.fullName,
          token
        }
      });

    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Login failed',
        error: error.message
      });
    }
  };


}