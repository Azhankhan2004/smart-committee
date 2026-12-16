// ------------------------------------------------------------------
// Logistic Regression — written from scratch (no ML library).
//
// Idea in simple words:
//   score = b + w1*x1 + w2*x2 + ...      (a weighted sum of the features)
//   probability = sigmoid(score) = 1 / (1 + e^-score)   → always 0..1
// Training = finding the weights (w) and bias (b) that make the
// predicted probabilities as close as possible to the real answers.
// We do that with Gradient Descent: start with all weights = 0, then
// repeat many times: look at the error, nudge every weight a little in
// the direction that reduces the error.
// ------------------------------------------------------------------

export type Sample = { x: number[]; y: 0 | 1 };

export type LogisticModel = {
  weights: number[];
  bias: number;
  /** Feature scaling learned from the training data (z = (x - mean) / std). */
  mean: number[];
  std: number[];
};

export function sigmoid(z: number): number {
  if (z >= 0) return 1 / (1 + Math.exp(-z));
  const e = Math.exp(z); // numerically safer for big negative z
  return e / (1 + e);
}

/** Standardise features so every feature has a similar scale. */
export function fitScaler(rows: number[][]): { mean: number[]; std: number[] } {
  const d = rows[0]?.length ?? 0;
  const mean = new Array(d).fill(0);
  const std = new Array(d).fill(0);
  for (const r of rows) r.forEach((v, j) => (mean[j] += v / rows.length));
  for (const r of rows) r.forEach((v, j) => (std[j] += (v - mean[j]) ** 2 / rows.length));
  return { mean, std: std.map((s) => Math.sqrt(s) || 1) };
}

export function scale(x: number[], mean: number[], std: number[]): number[] {
  return x.map((v, j) => (v - mean[j]) / std[j]);
}

export type TrainOptions = { learningRate?: number; epochs?: number; l2?: number };

/** Trains the model with batch gradient descent on the log-loss. */
export function trainLogistic(samples: Sample[], opts: TrainOptions = {}): LogisticModel {
  const { learningRate = 0.3, epochs = 1500, l2 = 0.001 } = opts;
  if (samples.length === 0) throw new Error("No training data.");
  const { mean, std } = fitScaler(samples.map((s) => s.x));
  const X = samples.map((s) => scale(s.x, mean, std));
  const d = X[0].length;
  const w = new Array(d).fill(0);
  let b = 0;
  const n = samples.length;

  for (let epoch = 0; epoch < epochs; epoch++) {
    const gw = new Array(d).fill(0);
    let gb = 0;
    for (let i = 0; i < n; i++) {
      const p = sigmoid(b + dot(w, X[i]));
      const err = p - samples[i].y; // how wrong we were for this example
      for (let j = 0; j < d; j++) gw[j] += (err * X[i][j]) / n;
      gb += err / n;
    }
    for (let j = 0; j < d; j++) w[j] -= learningRate * (gw[j] + l2 * w[j]);
    b -= learningRate * gb;
  }
  return { weights: w, bias: b, mean, std };
}

export function predictProba(model: LogisticModel, x: number[]): number {
  return sigmoid(model.bias + dot(model.weights, scale(x, model.mean, model.std)));
}

/** How much each feature pushed the score up (+) or down (−) for one example. */
export function contributions(model: LogisticModel, x: number[]): number[] {
  const z = scale(x, model.mean, model.std);
  return model.weights.map((w, j) => w * z[j]);
}

export type Metrics = { accuracy: number; precision: number; recall: number; baselineAccuracy: number; tested: number };

/** Measures the model on examples it has never seen. Threshold 0.5 = "will be late". */
export function evaluate(model: LogisticModel, test: Sample[]): Metrics {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  for (const s of test) {
    const pred = predictProba(model, s.x) >= 0.5 ? 1 : 0;
    if (pred === 1 && s.y === 1) tp++;
    else if (pred === 1 && s.y === 0) fp++;
    else if (pred === 0 && s.y === 0) tn++;
    else fn++;
  }
  const positives = tp + fn;
  // Baseline = a "dumb" model that always guesses the most common answer.
  const baselineAccuracy = Math.max(positives, test.length - positives) / (test.length || 1);
  return {
    accuracy: (tp + tn) / (test.length || 1),
    precision: tp + fp ? tp / (tp + fp) : 0,
    recall: tp + fn ? tp / (tp + fn) : 0,
    baselineAccuracy,
    tested: test.length,
  };
}

function dot(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}
