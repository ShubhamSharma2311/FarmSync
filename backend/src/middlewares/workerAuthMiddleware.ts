import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

interface WorkerAuthRequest extends Request {
  worker?: {
    workerId: string;
    email: string;
  };
}

export const workerAuth = async (req: WorkerAuthRequest, res: Response, next: NextFunction) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as any;
    
    req.worker = {
      workerId: decoded.workerId,
      email: decoded.email
    };

    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }
};