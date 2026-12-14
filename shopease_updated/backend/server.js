import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import app from "./src/app.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be set to a random value of at least 32 characters.");
  process.exit(1);
}
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    app.locals.mongooseReadyState = mongoose.connection.readyState;
    mongoose.connection.on("connected", () => { app.locals.mongooseReadyState = 1; });
    mongoose.connection.on("disconnected", () => { app.locals.mongooseReadyState = 0; });
    app.listen(process.env.PORT || 5000, () => console.log("ShopEase API listening"));
  })
  .catch(error => {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  });
