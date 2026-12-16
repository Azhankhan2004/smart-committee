// ------------------------------------------------------------------
// K-Means clustering — written from scratch.
//
// Unsupervised learning: nobody tells the algorithm the "right answer".
// It groups points that are close to each other:
//   1. pick k starting centres
//   2. give every point to its nearest centre
//   3. move every centre to the average of its points
//   4. repeat 2–3 until nothing changes
// ------------------------------------------------------------------

import { seededRandom } from "./random";

export type KMeansResult = { assignments: number[]; centroids: number[][]; iterations: number };

export function distance2(a: number[], b: number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
  return s;
}

/** k-means++ start (spread-out centres) + Lloyd iterations. Deterministic thanks to the seed. */
export function kmeans(points: number[][], k: number, seed = 42, maxIter = 100): KMeansResult {
  const distinct = uniquePoints(points);
  const kk = Math.max(0, Math.min(k, distinct.length));
  if (kk === 0) return { assignments: points.map(() => 0), centroids: [], iterations: 0 };

  const rand = seededRandom(seed);
  const centroids: number[][] = [distinct[Math.floor(rand() * distinct.length)].slice()];
  while (centroids.length < kk) {
    const d = distinct.map((p) => Math.min(...centroids.map((c) => distance2(p, c))));
    const total = d.reduce((a, b) => a + b, 0);
    let r = rand() * total;
    let idx = d.findIndex((v) => (r -= v) <= 0);
    if (idx < 0 || d[idx] === 0) idx = d.indexOf(Math.max(...d));
    centroids.push(distinct[idx].slice());
  }

  let assignments = new Array(points.length).fill(-1);
  let iterations = 0;
  for (; iterations < maxIter; iterations++) {
    const next = points.map((p) => nearest(p, centroids));
    const changed = next.some((a, i) => a !== assignments[i]);
    assignments = next;
    for (let c = 0; c < centroids.length; c++) {
      const members = points.filter((_, i) => assignments[i] === c);
      if (members.length) centroids[c] = members[0].map((_, j) => members.reduce((s, m) => s + m[j], 0) / members.length);
    }
    if (!changed) break;
  }
  return { assignments, centroids, iterations };
}

function nearest(p: number[], centroids: number[][]): number {
  let best = 0;
  for (let c = 1; c < centroids.length; c++) if (distance2(p, centroids[c]) < distance2(p, centroids[best])) best = c;
  return best;
}

function uniquePoints(points: number[][]): number[][] {
  const seen = new Set<string>();
  return points.filter((p) => {
    const key = p.map((v) => v.toFixed(6)).join(",");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
