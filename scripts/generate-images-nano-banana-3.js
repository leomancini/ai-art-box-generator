import fs from "fs";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { execFileSync } from "child_process";
import { slotOptions, styleNotes, stylePeople } from "../config.js";

dotenv.config();

// Same three-stage pipeline as generate-images-nano-banana.js
// (base scene -> restyled -> subject added), but every stage uses Nano Banana 3
// through the Interactions API.
//
// Usage: node scripts/generate-images-nano-banana-3.js [base] [styles] [subjects]
//   No stage arguments runs all three in order. Existing files are skipped,
//   so the script can be re-run to resume or to fill in failures.
//   LIMIT=n caps how many images each stage generates (for a test run).

const MODEL = "gemini-nano-banana-3";
const ASPECT_RATIO = "16:9";
const IMAGE_SIZE = "1K";
const CONCURRENCY = Number(process.env.CONCURRENCY || 4);
const LIMIT = Number(process.env.LIMIT || 0);
const MAX_ATTEMPTS = 4;
// A restyled image that differs from its source by less than this (RMSE, 0-1) is
// the model echoing the photo back, so it is retried and the most changed kept.
const MIN_STYLE_CHANGE = 0.075;
const STYLE_TRIES = 3;
const THINKING_LEVEL = process.env.THINKING_LEVEL || "medium"; // minimal | medium | high

const RUN_DIR = path.join("generated-images", "nano-banana-3");
const BASE_DIR = path.join(RUN_DIR, "0-base");
const STYLES_DIR = path.join(RUN_DIR, "1-styles");
const SUBJECTS_DIR = path.join(RUN_DIR, "2-subjects");

const [scenes, styles, subjects] = slotOptions;
// PNG output is only offered on v1beta (v1 is JPEG only)
const ai = new GoogleGenAI({ httpOptions: { apiVersion: "v1beta" } });

// Without this the model sometimes returns a portrait poster centered on a blank
// canvas, or lays the scene out as a poster with titles, slogans and a border.
const FULL_FRAME =
  "The result must be a landscape image where the artwork itself fills the entire frame edge to edge, with no blank margins or empty bars on any side. Apply only the visual style: do not lay it out as a poster or brochure, and do not add any titles, captions, slogans, logos, lettering, borders or decorative frames.";

// The one exception to "no lettering": it is part of a traditional Chinese painting
const CALLIGRAPHY =
  " The only exception is a short column of Chinese calligraphy and a red seal stamp in a corner, as part of the painting.";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function findImage(interaction) {
  if (interaction.output_image?.data) return interaction.output_image.data;
  for (const step of interaction.steps || []) {
    if (step.type !== "model_output") continue;
    for (const block of step.content || []) {
      if (block.type === "image" && block.data) return block.data;
    }
  }
  return null;
}

// text only for the base stage; text + source image for the edit stages
async function generate(text, sourcePath) {
  const input = sourcePath
    ? [
        {
          type: "image",
          mime_type: "image/png",
          data: fs.readFileSync(sourcePath).toString("base64")
        },
        { type: "text", text }
      ]
    : text;

  let lastError;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: MODEL,
        input,
        generation_config: { thinking_level: THINKING_LEVEL },
        response_format: {
          type: "image",
          mime_type: "image/png",
          aspect_ratio: ASPECT_RATIO,
          image_size: IMAGE_SIZE
        }
      });
      const data = findImage(interaction);
      if (data) return Buffer.from(data, "base64");
      lastError = new Error(
        `no image in response${
          interaction.output_text ? `: ${interaction.output_text}` : ""
        }`
      );
    } catch (error) {
      lastError = error;
      // bad key / bad request won't get better on retry
      if ([400, 401, 402, 403, 404].includes(error.status)) break;
    }
    if (attempt < MAX_ATTEMPTS) await delay(5000 * attempt);
  }
  throw lastError;
}

// How far apart two same-size images are, 0 (identical) to 1, via ImageMagick
function difference(a, b) {
  let out;
  try {
    out = execFileSync("magick", ["compare", "-metric", "RMSE", a, b, "null:"], { stdio: "pipe" }).toString();
  } catch (error) {
    out = String(error.stderr || ""); // compare exits 1 when the images differ
  }
  const match = out.match(/\(([\d.e-]+)\)/);
  return match ? Number(match[1]) : 1;
}

async function runStage(name, dir, jobs) {
  fs.mkdirSync(dir, { recursive: true });
  let pending = jobs.filter((job) => !fs.existsSync(job.out));
  const skipped = jobs.length - pending.length;
  const missingSource = pending.filter(
    (job) => job.source && !fs.existsSync(job.source)
  );
  pending = pending.filter((job) => !missingSource.includes(job));
  if (LIMIT > 0) pending = pending.slice(0, LIMIT);

  console.log(
    `\n== ${name}: ${pending.length} to generate, ${skipped} already done` +
      (missingSource.length
        ? `, ${missingSource.length} waiting on a missing source image`
        : "")
  );

  const failed = [];
  let done = 0;
  let next = 0;
  async function worker() {
    while (next < pending.length) {
      const job = pending[next++];
      try {
        let best = null;
        for (let attempt = 1; attempt <= (job.minChange ? STYLE_TRIES : 1); attempt++) {
          fs.writeFileSync(job.out, await generate(job.text, job.source));
          if (!job.minChange) break;
          const change = difference(job.source, job.out);
          if (!best || change > best.change) best = { change, data: fs.readFileSync(job.out) };
          if (change >= job.minChange) break;
        }
        if (best) fs.writeFileSync(job.out, best.data);
        const note = best ? ` (change ${best.change.toFixed(3)}${best.change < job.minChange ? ", still close to the source" : ""})` : "";
        console.log(`ok   [${++done}/${pending.length}] ${job.out}${note}`);
      } catch (error) {
        failed.push({ out: job.out, error: error.message });
        console.log(`FAIL [${++done}/${pending.length}] ${job.out}: ${error.message}`);
      }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  return {
    stage: name,
    generated: pending.length - failed.length,
    skipped,
    missingSource: missingSource.map((job) => job.out),
    failed
  };
}

const stages = {
  base: () =>
    runStage(
      "base",
      BASE_DIR,
      scenes.map((scene, i) => ({
        out: path.join(BASE_DIR, `${i}.png`),
        text: scene
      }))
    ),
  styles: () =>
    runStage(
      "styles",
      STYLES_DIR,
      scenes.flatMap((_, i) =>
        styles.map((style, j) => ({
          out: path.join(STYLES_DIR, `${i}-${j}.png`),
          source: path.join(BASE_DIR, `${i}.png`),
          minChange: MIN_STYLE_CHANGE,
          text: `Redraw this image as ${style} (${styleNotes[j]}). Keep the layout: same composition, framing and viewpoint, with every person, vehicle, building and object at the same size and in the same position. Any people should be ${stylePeople[j]}, in the same places and poses. Details may be adapted to suit the style, but nothing should be added, removed, moved or resized. Change the rendering completely: rebuild every surface from the marks of that style rather than from photographic detail. It must be instantly recognizable as that style and look nothing like a photograph. ${FULL_FRAME}${j === 3 ? CALLIGRAPHY : ""}`
        }))
      )
    ),
  subjects: () =>
    runStage(
      "subjects",
      SUBJECTS_DIR,
      scenes.flatMap((_, i) =>
        styles.flatMap((_, j) =>
          subjects.map((subject, k) => ({
            out: path.join(SUBJECTS_DIR, `${i}-${j}-${k}.png`),
            source: path.join(STYLES_DIR, `${i}-${j}.png`),
            text: `Add a person who is ${subject} to this scene, with whatever props that needs. The person should be one of the ${stylePeople[j]}. The person and what they are doing must be obvious at a glance, the first thing a viewer notices: place them prominently in the foreground, large (about a third to half the height of the image), fully visible and unobstructed, with the activity and its props unmistakable. Never tiny, distant, in silhouette or hidden inside a vehicle or building. Change only that: keep the art style, composition, framing, colors and everything else in the image exactly as it is. The image must stay stylized in its existing style, never photorealistic. ${FULL_FRAME}`
          }))
        )
      )
    )
};

const requested = process.argv.slice(2);
const unknown = requested.filter((name) => !stages[name]);
if (unknown.length) {
  console.error(`Unknown stage: ${unknown.join(", ")} (use base, styles, subjects)`);
  process.exit(1);
}
if (!process.env.GEMINI_API_KEY && !process.env.GOOGLE_API_KEY) {
  console.error("No GEMINI_API_KEY found. Add it to .env in the repo root.");
  process.exit(1);
}

const results = [];
for (const name of Object.keys(stages)) {
  if (requested.length && !requested.includes(name)) continue;
  results.push(await stages[name]());
}

const timestamp = new Date().toISOString();
const reportPath = `data/generation-report-${timestamp.replace(/[:.]/g, "-")}.json`;
fs.writeFileSync(
  reportPath,
  JSON.stringify(
    { timestamp, model: MODEL, aspectRatio: ASPECT_RATIO, imageSize: IMAGE_SIZE, limit: LIMIT || null, results },
    null,
    2
  )
);

console.log("");
for (const r of results) {
  console.log(
    `${r.stage}: ${r.generated} generated, ${r.skipped} skipped, ${r.failed.length} failed` +
      (r.missingSource.length ? `, ${r.missingSource.length} missing source` : "")
  );
}
console.log(`Report: ${reportPath}`);
if (results.some((r) => r.failed.length || r.missingSource.length)) process.exitCode = 1;
