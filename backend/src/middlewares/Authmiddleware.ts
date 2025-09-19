import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";

export interface AuthRequest extends Request {
    farmerId?: string;
    user?: {
        userId: string;
        email: string;
        role: string;
    };
}

export async function authenticateToken(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    const token = req.cookies.token || req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
        res.status(401).json({ message: "SignUp/SignIn again" });
        return;
    }

    try {
        const decoded =  jwt.verify(token, process.env.JWT_SECRET || "default_secret") as any;
        req.farmerId = decoded.id;
        req.user = {
            userId: decoded.id || decoded.userId,
            email: decoded.email,
            role: decoded.role || 'farmer'
        };
        next();
    } catch (error) {
        res.status(401).json({ message: "Invalid token" });
        return;
    }
}


