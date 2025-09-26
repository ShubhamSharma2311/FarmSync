import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import Buyer from '../../models/BuyerModel';

export class BuyerAuthController {
  
  // Buyer Registration
  static registerBuyer = async (req: Request, res: Response) => {
    try {
      const { email, password, fullName, contactNumber } = req.body;

      if (!email || !password || !fullName || !contactNumber) {
        return res.status(400).json({
          success: false,
          message: 'All fields are required'
        });
      }

      // Check if buyer exists
      const existingBuyer = await Buyer.findOne({ email });
      if (existingBuyer) {
        return res.status(400).json({
          success: false,
          message: 'Buyer already exists with this email'
        });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create buyer
      const newBuyer = new Buyer({
        email,
        password: hashedPassword,
        fullName,
        contactNumber
      });

      await newBuyer.save();

      // Generate token
      const token = jwt.sign(
        { buyerId: newBuyer._id, email: newBuyer.email, type: 'buyer' },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: '30d' }
      );

      res.status(201).json({
        success: true,
        message: 'Buyer registered successfully',
        data: {
          buyerId: newBuyer._id,
          email: newBuyer.email,
          fullName: newBuyer.fullName,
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

  // Buyer Login
  static loginBuyer = async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Email and password required'
        });
      }

      // Find buyer
      const buyer = await Buyer.findOne({ email });
      if (!buyer) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
      }

      if (!buyer.isActive) {
        return res.status(401).json({
          success: false,
          message: 'Account is inactive'
        });
      }

      // Check password
      const isMatch = await bcrypt.compare(password, buyer.password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials'
        });
      }

      // Generate token
      const token = jwt.sign(
        { buyerId: buyer._id, email: buyer.email, type: 'buyer' },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: '30d' }
      );

      res.json({
        success: true,
        message: 'Login successful',
        data: {
          buyerId: buyer._id,
          email: buyer.email,
          fullName: buyer.fullName,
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