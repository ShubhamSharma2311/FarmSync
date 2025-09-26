import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

interface BuyerAuthRequest extends Request {
  buyer?: {
    buyerId: string;
    email: string;
  };
}

export const buyerAuth = async (req: BuyerAuthRequest, res: Response, next: NextFunction) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as any;
    
    if (decoded.type !== 'buyer') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token type'
      });
    }
    
    req.buyer = {
      buyerId: decoded.buyerId,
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