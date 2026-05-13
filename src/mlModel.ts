// mlModel.ts
// Real on-device inference for the DermaBuddy skin model using TensorFlow.js.
// The model was trained with Google Teachable Machine (Image Project) and
// the files are bundled locally in `public/model/` so the app works offline.
// We load model.json + metadata.json, preprocess the input image to 224x224
// normalized to [-1, 1], and return the top class.

import * as tf from "@tensorflow/tfjs";

export type SkinType = "Oily" | "Dry" | "Combination" | "Sensitive";

export type RiskLevel = "Low" | "Medium" | "High";

export interface SkinPrediction {
  condition: string;
  confidence: number; // 0..1
  riskLevel: RiskLevel;
  advice: string;
  allScores: { label: string; score: number }[];
}

// Vite injects BASE_URL based on the `base` setting in vite.config.ts.
// Defaults to "/" — the model files live in `public/model/`.
const MODEL_BASE_URL = `${import.meta.env.BASE_URL}model/`;
const MODEL_URL = `${MODEL_BASE_URL}model.json`;
const METADATA_URL = `${MODEL_BASE_URL}metadata.json`;

// Teachable Machine image models default to 224x224 input.
const IMAGE_SIZE = 224;

let modelPromise: Promise<tf.LayersModel> | null = null;
let labelsPromise: Promise<string[]> | null = null;
let backendPromise: Promise<void> | null = null;

function ensureBackend(): Promise<void> {
  if (!backendPromise) {
    backendPromise = (async () => {
      try {
        await tf.setBackend("webgl");
        await tf.ready();
        tf.tidy(() => tf.zeros([1]).square().dataSync());
      } catch {
        try {
          await tf.setBackend("cpu");
          await tf.ready();
        } catch (err) {
          // eslint-disable-next-line no-console
          console.error("TF.js failed to initialize any backend", err);
          throw err;
        }
      }
    })();
  }
  return backendPromise;
}

export function loadModel(): Promise<tf.LayersModel> {
  if (!modelPromise) {
    modelPromise = ensureBackend()
      .then(() => tf.loadLayersModel(MODEL_URL))
      .catch((err) => {
        modelPromise = null;
        throw err;
      });
  }
  return modelPromise;
}

export function loadLabels(): Promise<string[]> {
  if (!labelsPromise) {
    labelsPromise = fetch(METADATA_URL)
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to fetch metadata: ${r.status}`);
        return r.json();
      })
      .then((meta: { labels?: string[] }) => {
        if (!Array.isArray(meta.labels)) {
          throw new Error("metadata.json missing 'labels' array");
        }
        return meta.labels;
      })
      .catch((err) => {
        labelsPromise = null;
        throw err;
      });
  }
  return labelsPromise;
}

export function warmUpModel(): void {
  void loadModel();
  void loadLabels();
}

export async function predictSkinCondition(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  skinType: SkinType | null,
): Promise<SkinPrediction> {
  const [model, labels] = await Promise.all([loadModel(), loadLabels()]);

  const logits = tf.tidy(() => {
    const img = tf.browser.fromPixels(source);
    const resized = tf.image.resizeBilinear(img, [IMAGE_SIZE, IMAGE_SIZE]);
    const normalized = resized.toFloat().div(127.5).sub(1);
    const batched = normalized.expandDims(0);
    return model.predict(batched) as tf.Tensor;
  });

  const data = await logits.data();
  logits.dispose();

  const scores = Array.from(data);
  const allScores = labels.map((label, i) => ({
    label,
    score: scores[i] ?? 0,
  }));

  let bestIdx = 0;
  for (let i = 1; i < scores.length; i += 1) {
    if ((scores[i] ?? 0) > (scores[bestIdx] ?? 0)) bestIdx = i;
  }

  const condition = labels[bestIdx] ?? "Unknown";
  const confidence = scores[bestIdx] ?? 0;
  const riskLevel = riskFromConfidenceAndLabel(condition, confidence);
  const advice = adviceFor(condition, riskLevel, skinType);

  return {
    condition,
    confidence,
    riskLevel,
    advice,
    allScores: allScores.sort((a, b) => b.score - a.score),
  };
}

function riskFromConfidenceAndLabel(
  label: string,
  confidence: number,
): RiskLevel {
  const safe = /(normal|healthy|clear|none|no\s*issue)/i.test(label);
  if (safe) return "Low";
  if (confidence >= 0.75) return "High";
  if (confidence >= 0.5) return "Medium";
  return "Low";
}

function adviceFor(
  condition: string,
  risk: RiskLevel,
  skinType: SkinType | null,
): string {
  const skinPrefix = skinType ? `For ${skinType.toLowerCase()} skin: ` : "";
  if (risk === "High") {
    return `${skinPrefix}Detected "${condition}" with high confidence. Please consult a dermatologist for an in-person evaluation.`;
  }
  if (risk === "Medium") {
    return `${skinPrefix}Detected possible "${condition}". Monitor for changes over the next 1–2 weeks and follow a gentle, fragrance-free routine.`;
  }
  return `${skinPrefix}Skin appears within healthy range. Maintain your daily routine, hydrate, and use SPF 30+ every day.`;
}
