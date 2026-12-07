import mongoose from "mongoose";

export default async function connectDB() {
  if (!process.env.MONGODB_URI)
    throw new Error("MONGODB_URI is missing. Run npm run setup first.");
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });
  console.log("MongoDB connected.");
}
