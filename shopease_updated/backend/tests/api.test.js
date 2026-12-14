import {before,after,beforeEach,test} from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import {MongoMemoryServer} from "mongodb-memory-server";
import request from "supertest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import app from "../src/app.js";
import {User,Product,Order,Review,Question,Coupon} from "../src/models.js";
let mongo,customerToken,adminToken,product;
before(async()=>{process.env.JWT_SECRET="test-secret-long-enough-for-tests";mongo=await MongoMemoryServer.create();await mongoose.connect(mongo.getUri());});
beforeEach(async()=>{
 await Promise.all([User.deleteMany({}),Product.deleteMany({}),Order.deleteMany({}),Review.deleteMany({}),Question.deleteMany({}),Coupon.deleteMany({})]);
 const c=await User.create({name:"Test Customer",email:"customer@test.com",password:await bcrypt.hash("Password123!",4)});
 const a=await User.create({name:"Test Admin",email:"admin@test.com",password:await bcrypt.hash("Password123!",4),role:"admin"});
 customerToken=jwt.sign({id:c._id},process.env.JWT_SECRET);adminToken=jwt.sign({id:a._id},process.env.JWT_SECRET);
 product=await Product.create({name:"Test Speaker",price:100,stock:5,category:"Audio"});
});
after(async()=>{await mongoose.disconnect();await mongo.stop();});
test("health endpoint",async()=>{const r=await request(app).get("/api/health").expect(200);assert.equal(r.body.status,"ok");});
test("register and login customer",async()=>{await request(app).post("/api/auth/register").send({name:"New User",email:"new@test.com",password:"Password123!"}).expect(201);const r=await request(app).post("/api/auth/login").send({email:"new@test.com",password:"Password123!"}).expect(200);assert.ok(r.body.token);assert.equal(await User.countDocuments({email:"new@test.com"}),1);});
test("reject short password",async()=>{const r=await request(app).post("/api/auth/register").send({name:"New User",email:"new@test.com",password:"123"}).expect(400);assert.equal(r.body.message,"Validation failed");});
test("public product listing",async()=>{const r=await request(app).get("/api/products").expect(200);assert.equal(r.body[0].name,"Test Speaker");});
test("customer forbidden from admin product create",async()=>{await request(app).post("/api/products").set("Authorization",`Bearer ${customerToken}`).send({name:"Nope",price:3,stock:2}).expect(403);});
test("admin creates product",async()=>{const r=await request(app).post("/api/products").set("Authorization",`Bearer ${adminToken}`).send({name:"New Item",price:55,stock:3}).expect(201);assert.equal(r.body.name,"New Item");});
test("checkout creates order and decrements stock",async()=>{const r=await request(app).post("/api/orders").set("Authorization",`Bearer ${customerToken}`).send({shippingAddress:"12 Main Street, Bengaluru",items:[{productId:String(product._id),quantity:2}]}).expect(201);assert.equal(r.body.total,200);assert.equal((await Product.findById(product._id)).stock,3);assert.equal(await Order.countDocuments({user:jwt.decode(customerToken).id}),1);});
test("checkout rejects insufficient stock without decrement",async()=>{await request(app).post("/api/orders").set("Authorization",`Bearer ${customerToken}`).send({shippingAddress:"12 Main Street, Bengaluru",items:[{productId:String(product._id),quantity:9}]}).expect(409);assert.equal((await Product.findById(product._id)).stock,5);});
test("admin updates order status",async()=>{const o=await Order.create({user:new mongoose.Types.ObjectId(),items:[{product:product._id,name:product.name,price:100,quantity:1}],total:100,shippingAddress:"12 Main Street, Bengaluru"});const r=await request(app).patch(`/api/orders/${o._id}/status`).set("Authorization",`Bearer ${adminToken}`).send({status:"Shipped"}).expect(200);assert.equal(r.body.status,"Shipped");});

test("customer can only see their own orders",async()=>{
 const other=await User.create({name:"Other Customer",email:"other@test.com",password:await bcrypt.hash("Password123!",4)});
 await Order.create({user:other._id,items:[{product:product._id,name:product.name,price:100,quantity:1}],total:100,shippingAddress:"12 Main Street, Bengaluru"});
 const r=await request(app).get("/api/orders/my").set("Authorization",`Bearer ${customerToken}`).expect(200);
 assert.equal(r.body.length,0);
});
test("reject duplicate registration",async()=>{
 await User.create({name:"Existing",email:"duplicate@test.com",password:"hashed"});
 await request(app).post("/api/auth/register").send({name:"Duplicate",email:"duplicate@test.com",password:"Password123!"}).expect(409);
});
test("reject invalid product id",async()=>{await request(app).get("/api/products/not-an-id").expect(400);});
test("reject unauthenticated order history",async()=>{await request(app).get("/api/orders/my").expect(401);});
test("wishlist and cart persist in MongoDB for user",async()=>{
 await request(app).post(`/api/user/wishlist/${product._id}`).set("Authorization",`Bearer ${customerToken}`).expect(200);
 const wl=await request(app).get("/api/user/wishlist").set("Authorization",`Bearer ${customerToken}`).expect(200);
 assert.equal(wl.body.length,1);
 await request(app).post("/api/user/cart").set("Authorization",`Bearer ${customerToken}`).send({productId:String(product._id),quantity:2}).expect(200);
 const cart=await request(app).get("/api/user/cart").set("Authorization",`Bearer ${customerToken}`).expect(200);
 assert.equal(cart.body[0].quantity,2);
});
test("reviews update product rating and Q&A persists",async()=>{
 const rev=await request(app).post(`/api/products/${product._id}/reviews`).set("Authorization",`Bearer ${customerToken}`).send({rating:5,title:"Awesome",comment:"Super clear sound!"}).expect(201);
 assert.equal(rev.body.rating,5);
 assert.equal(rev.body.numReviews,1);
 const q=await request(app).post(`/api/products/${product._id}/questions`).set("Authorization",`Bearer ${customerToken}`).send({question:"Is charger included?"}).expect(201);
 const ans=await request(app).post(`/api/products/${product._id}/questions/${q.body._id}/answers`).set("Authorization",`Bearer ${adminToken}`).send({answer:"Yes, USB-C cable included."}).expect(201);
 assert.equal(ans.body.answers.length,1);
});
test("coupon discount applies at checkout and customer cancel restores stock",async()=>{
 await Coupon.create({code:"TEST20",description:"20% off",discountType:"percent",discountValue:20,minOrderAmount:100});
 const orderRes=await request(app).post("/api/orders").set("Authorization",`Bearer ${customerToken}`).send({shippingAddress:"12 Main Street, Bengaluru",couponCode:"TEST20",paymentMethod:"UPI",items:[{productId:String(product._id),quantity:2}]}).expect(201);
 assert.equal(orderRes.body.subtotal,200);
 assert.equal(orderRes.body.discount,40);
 assert.equal(orderRes.body.total,160);
 assert.equal((await Product.findById(product._id)).stock,3);
 const cancelRes=await request(app).patch(`/api/orders/${orderRes.body._id}/cancel`).set("Authorization",`Bearer ${customerToken}`).send({reason:"Changed mind"}).expect(200);
 assert.equal(cancelRes.body.status,"Cancelled");
 assert.equal((await Product.findById(product._id)).stock,5);
});
test("saved addresses and admin analytics work",async()=>{
 const addr=await request(app).post("/api/auth/addresses").set("Authorization",`Bearer ${customerToken}`).send({label:"Home",fullName:"Test Customer",phone:"9876543210",street:"12 MG Road",city:"Bengaluru",state:"Karnataka",pincode:"560001"}).expect(201);
 assert.equal(addr.body.length,1);
 const analytics=await request(app).get("/api/orders/admin/analytics").set("Authorization",`Bearer ${adminToken}`).expect(200);
 assert.equal(analytics.body.totalProducts,1);
});
