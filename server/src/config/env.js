import dotenv from "dotenv";

dotenv.config();

const rawClientUrls = process.env.CLIENT_URL || "http://localhost:5173,http://localhost:5174";

export const env = {
  port: process.env.PORT || 5000,
  clientUrls: rawClientUrls.split(",").map((item) => item.trim()).filter(Boolean),
  mongodbUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/neoncode-live",
  jwtSecret: process.env.JWT_SECRET || "replace_me",
  judge0BaseUrl: process.env.JUDGE0_BASE_URL || "https://ce.judge0.com",
  judge0AuthToken: process.env.JUDGE0_AUTH_TOKEN || "",
  githubToken: process.env.GITHUB_TOKEN || ""
};
