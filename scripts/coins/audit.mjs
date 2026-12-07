import process from "node:process"
import console from "node:console"
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { drawCoinFace } from '../../src/features/coin/random.ts'

// One predeclared sample. The diagnostic never retries a valid statistical result.
const samples = 100_000
const transitions = { AA: 0, AB: 0, BA: 0, BB: 0 }
const longest = { heads: 0, tails: 0, alternating: 0 }
let heads = 0
let run = 0
let alternating = 0
let prior

for (let index = 0; index < samples; index++) {
  const face = drawCoinFace()
  if (face === 'heads') heads++
  if (prior) {
    const a = prior === 'heads' ? 'A' : 'B'
    const b = face === 'heads' ? 'A' : 'B'
    transitions[a + b]++
  }
  run = prior === face ? run + 1 : 1
  alternating = prior && prior !== face ? alternating + 1 : 1
  longest[face] = Math.max(longest[face], run)
  longest.alternating = Math.max(longest.alternating, alternating)
  prior = face
}

function twoSidedNormal(z) {
  const x = Math.abs(z) / Math.SQRT2
  const t = 1 / (1 + .3275911 * x)
  return (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - .284496736) * t + .254829592) * t) * Math.exp(-x * x)
}

const tails = samples - heads
const p = heads / samples
const same = transitions.AA + transitions.BB
const different = transitions.AB + transitions.BA
const observedRuns = different + 1
const twiceProduct = 2 * heads * tails
const expectedRuns = 1 + twiceProduct / samples
const runsSd = Math.sqrt(twiceProduct * (twiceProduct - samples) / (samples ** 2 * (samples - 1)))
const runsZ = Math.sign(observedRuns - expectedRuns) * Math.max(0, Math.abs(observedRuns - expectedRuns) - .5) / runsSd
const distributionZ = (Math.abs(heads - samples / 2) - .5) / Math.sqrt(samples / 4)
const leftHeads = transitions.AA + transitions.AB
const rightHeads = transitions.AA + transitions.BA
const corr = (transitions.AA * transitions.BB - transitions.AB * transitions.BA) /
  Math.sqrt(leftHeads * rightHeads * (samples - 1 - leftHeads) * (samples - 1 - rightHeads))
const z = 1.95996398454
const center = (p + z * z / (2 * samples)) / (1 + z * z / samples)
const delta = z * Math.sqrt(p * (1 - p) / samples + z * z / (4 * samples ** 2)) / (1 + z * z / samples)

const report = {
  recordedAt: new Date().toISOString(),
  runtime: process.version,
  samples, heads, tails,
  percent: { heads: 100 * p, tails: 100 * (1 - p) },
  transitions,
  sameResultPercent: 100 * same / (samples - 1),
  alternatingResultPercent: 100 * different / (samples - 1),
  longestStreaks: longest,
  runsTest: { method: 'Wald–Wolfowitz, normal approximation with continuity correction', observed: observedRuns,
    expected: expectedRuns, z: runsZ, pTwoSided: Math.min(1, twoSidedNormal(runsZ)) },
  lagOneAutocorrelation: corr,
  binomialConfidenceInterval95: { method: 'Wilson', headsProportion: [center - delta, center + delta] },
  distributionTest: { method: 'Two-sided binomial, normal approximation with continuity correction',
    nullHeadsProportion: .5, z: distributionZ, pTwoSided: Math.min(1, twoSidedNormal(distributionZ)) },
  interpretation: 'Descriptive results from native Web Crypto. This diagnostic cannot prove cryptographic security or fairness.',
}

const file = process.argv[2] ?? 'artifacts/coin-polish/fairness-audit/web-crypto-100000.json'
await mkdir(dirname(file), { recursive: true })
await writeFile(file, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' })
console.log(JSON.stringify(report, null, 2))
