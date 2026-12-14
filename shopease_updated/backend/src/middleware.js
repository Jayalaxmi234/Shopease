import jwt from "jsonwebtoken";
import {validationResult} from "express-validator";
import {User} from "./models.js";
export async function protect(req,res,next){
 try{
  const token=(req.headers.authorization||"").startsWith("Bearer ")?req.headers.authorization.slice(7):null;
  if(!token)return res.status(401).json({message:"Authentication required"});
  const payload=jwt.verify(token,process.env.JWT_SECRET);
  req.user=await User.findById(payload.id).select("_id name email role");
  if(!req.user)return res.status(401).json({message:"Account not found"});
  next();
 }catch(e){if(["JsonWebTokenError","TokenExpiredError"].includes(e.name))return res.status(401).json({message:"Invalid or expired token"});next(e);}
}
export function admin(req,res,next){if(req.user?.role!=="admin")return res.status(403).json({message:"Administrator access required"});next();}
export function validate(req,res,next){const e=validationResult(req);if(!e.isEmpty())return res.status(400).json({message:"Validation failed",errors:e.array().map(x=>({field:x.path,message:x.msg}))});next();}
