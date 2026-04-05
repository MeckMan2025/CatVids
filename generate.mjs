import "dotenv/config";
import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

// --- Config ---
const GOOGLE_API_KEY = process.env.GOOGLE_API_KEY;
const R2_ACCESS_KEY_ID = process.env.ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.SECRET_KEY_ACCESS;
const R2_ENDPOINT = process.env.ENDPOINTS_FOR_S3_CLIENTS_DEFAULT;
const R2_BUCKET = "cat-vids";
const MAX_RETRIES = 3;

// Validate env
for (const [name, val] of Object.entries({
  GOOGLE_API_KEY,
  ACCESS_KEY_ID: R2_ACCESS_KEY_ID,
  SECRET_KEY_ACCESS: R2_SECRET_ACCESS_KEY,
  ENDPOINTS_FOR_S3_CLIENTS_DEFAULT: R2_ENDPOINT,
})) {
  if (!val) {
    console.error(`Error: ${name} not set in .env`);
    process.exit(1);
  }
}

// --- Load schedule ---
const schedule = JSON.parse(
  fs.readFileSync(new URL("./weekly-schedule.json", import.meta.url), "utf-8")
);
const dayIndex = Math.floor(Date.now() / 86400000) % 30;
const todayEntry = schedule[dayIndex];
const today = new Date().toISOString().split("T")[0];

console.log(`\n=== CatVids Generator ===`);
console.log(`Date: ${today}`);
console.log(`Day index: ${dayIndex} — "${todayEntry.title}"`);

// --- Veo 3.1 generation ---
const ai = new GoogleGenAI({ apiKey: GOOGLE_API_KEY });

async function generateVideo(prompt, attempt) {
  console.log(`\nAttempt ${attempt}/${MAX_RETRIES}: Generating video...`);
  console.log(`Prompt: ${prompt.substring(0, 100)}...`);

  let operation = await ai.models.generateVideos({
    model: "veo-3.1-lite-generate-preview",
    prompt,
    config: {
      durationSeconds: 8,
      aspectRatio: "9:16",
      resolution: "720p",
    },
  });

  // Poll until done
  while (!operation.done) {
    await new Promise((r) => setTimeout(r, 10000));
    operation = await ai.operations.getVideosOperation({ operation });
    process.stdout.write(".");
  }
  console.log("\nGeneration complete.");

  const video = operation.response?.generatedVideos?.[0];
  if (!video) {
    const reasons = operation.response?.raiMediaFilteredReasons;
    if (reasons) {
      throw new Error(`Safety filter triggered: ${JSON.stringify(reasons)}`);
    }
    throw new Error(
      "No video in response: " + JSON.stringify(operation.response, null, 2)
    );
  }

  return video;
}

// --- R2 upload ---
const s3 = new S3Client({
  region: "auto",
  endpoint: R2_ENDPOINT,
  credentials: {
    accessKeyId: R2_ACCESS_KEY_ID,
    secretAccessKey: R2_SECRET_ACCESS_KEY,
  },
});

async function uploadToR2(filePath, key, metadata) {
  console.log(`Uploading to R2: ${key}`);
  const body = fs.readFileSync(filePath);
  await s3.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET,
      Key: key,
      Body: body,
      ContentType: "video/mp4",
      Metadata: metadata,
    })
  );
  console.log(`Upload complete. Size: ${(body.length / 1024 / 1024).toFixed(1)} MB`);
}

// --- Main ---
async function main() {
  const slug = todayEntry.filename.replace(/^day\d+-/, "").replace(/\.mp4$/, "");
  const r2Key = `videos/${today}-${slug}.mp4`;
  const tmpFile = `/tmp/catvid-${Date.now()}.mp4`;

  let lastError;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const video = await generateVideo(todayEntry.prompt, attempt);

      // Download to temp file
      console.log("Downloading MP4...");
      await ai.files.download({ file: video.video, downloadPath: tmpFile });
      const size = fs.statSync(tmpFile).size;
      console.log(`Downloaded: ${(size / 1024 / 1024).toFixed(1)} MB`);

      // Upload to R2
      await uploadToR2(tmpFile, r2Key, {
        title: todayEntry.title,
        day: String(todayEntry.day),
        prompt: todayEntry.prompt.substring(0, 1024),
      });

      // Cleanup
      fs.unlinkSync(tmpFile);
      console.log(`\nDone! Video live at: https://catvids.meckman.org/video/${r2Key}`);
      return;
    } catch (err) {
      lastError = err;
      console.error(`Attempt ${attempt} failed: ${err.message}`);
      if (fs.existsSync(tmpFile)) fs.unlinkSync(tmpFile);
      if (attempt < MAX_RETRIES) {
        const wait = 5000 * attempt;
        console.log(`Retrying in ${wait / 1000}s...`);
        await new Promise((r) => setTimeout(r, wait));
      }
    }
  }

  console.error(`\nAll ${MAX_RETRIES} attempts failed.`);
  console.error(`Last error: ${lastError.message}`);
  process.exit(1);
}

main();
