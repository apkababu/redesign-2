import mongoose from "mongoose";
import connectDB from "./config/db.js";
import { createApp } from "./app.js";

try {
  if (
    !process.env.JWT_SECRET ||
    process.env.JWT_SECRET.length < 32 ||
    process.env.JWT_SECRET.startsWith("replace_")
  ) {
    throw new Error(
      "Set a unique JWT_SECRET of at least 32 characters. Run npm run setup to create local settings.",
    );
  }
  await connectDB();
  const server = createApp().listen(Number(process.env.PORT || 5000), () =>
    console.log(`SkillPulse API: http://localhost:${process.env.PORT || 5000}`),
  );
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () =>
      server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
      }),
    );
  }
} catch (error) {
  console.error(`Startup failed: ${error.message}`);
  console.error(
    "For ECONNREFUSED: start MongoDB Community Server, or set an Atlas MONGODB_URI in backend/.env. Compass alone is not a database server.",
  );
  process.exit(1);
}
