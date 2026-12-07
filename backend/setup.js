import { existsSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

if (existsSync(".env")) {
  console.log(".env already exists. Your settings were left unchanged.");
} else {
  writeFileSync(
    ".env",
    `PORT=5000\nMONGODB_URI=mongodb://127.0.0.1:27017/skillpulse\nJWT_SECRET=${randomBytes(48).toString("hex")}\nFRONTEND_URL=http://localhost:1234\nNODE_ENV=development\nTRUST_PROXY=0\n`,
  );
  console.log(
    "Created .env with a unique JWT secret. Start MongoDB, then run npm start.",
  );
}
