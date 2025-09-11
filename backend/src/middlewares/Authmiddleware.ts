import jwt from "jsonwebtoken";
import { Request, Response, NextFunction } from "express";

export interface AuthRequest extends Request {
    farmerId? : string;
}

export function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
    const token = req.cookies.token;
    if (!token) {
        return res.status(401).json({ message: "SignUp/SignIn again" });
    }

    const decoded =  jwt.verify(token , process.env.JWT_SECRET || "default_secret") as {id : string};
    req.farmerId = decoded.id;
    next();
}


