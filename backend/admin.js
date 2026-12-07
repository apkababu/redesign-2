import mongoose from "mongoose";
import connectDB from "./config/db.js";
import User from "./models/User.js";

const email = process.argv[2]?.trim().toLowerCase();
try {
  if (!email)
    throw new Error("Usage: npm run admin -- your-account@example.com");
  await connectDB();
  const user = await User.findOneAndUpdate(
    { email },
    { role: "admin" },
    { new: true },
  );
  if (!user)
    throw new Error(
      "Create this account through the website first, then run this command again.",
    );
  console.log(`${user.username} is now an administrator. Refresh the website.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
