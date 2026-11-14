// Creates server/.env with a random JWT secret (only if it doesn't exist yet)
import fs from "fs";
import crypto from "crypto";

const target = new URL("../server/.env", import.meta.url);
if (fs.existsSync(target)) {
  console.log("server/.env already exists - leaving it alone.");
} else {
  const example = fs.readFileSync(new URL("../server/.env.example", import.meta.url), "utf8");
  const secret = crypto.randomBytes(48).toString("hex");
  fs.writeFileSync(target, example.replace("change_me_to_a_long_random_string", secret));
  console.log("Created server/.env  ->  now open it and add your GEMINI_API_KEY (and optionally UNSPLASH_ACCESS_KEY / MONGO_URI).");
}
