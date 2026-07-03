import { distros } from "./distros";
import type { DistroProfile, MatchInput, MatchResult, TraitKey, TraitScores } from "./types";

const defaultWeights: TraitScores = {
  easy: 7,
  familiar: 6,
  pretty: 5,
  fast: 5,
  stable: 7,
  gaming: 5,
  customizable: 4,
  private: 5,
  lowMaintenance: 7,
  adventurous: 3,
};

const traitLabels: Record<TraitKey, string> = {
  easy: "keeps the first week gentle",
  familiar: "does not make everything feel alien",
  pretty: "cares about the vibe",
  fast: "feels quick on its feet",
  stable: "does not love surprise drama",
  gaming: "leaves room for games",
  customizable: "lets you make it yours",
  private: "keeps your business yours",
  lowMaintenance: "does not turn every night into homework",
  adventurous: "has enough spark to be memorable",
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const preferenceWeights = (input: MatchInput): TraitScores =>
  input.preferences.reduce<TraitScores>(
    (weights, answer) => ({
      ...weights,
      [answer.trait]: clamp((weights[answer.trait] + answer.value) / 2, 0, 10),
    }),
    defaultWeights,
  );

const preferenceScore = (distro: DistroProfile, weights: TraitScores) => {
  const entries = Object.entries(weights) as Array<[TraitKey, number]>;
  const totalWeight = entries.reduce((sum, [, weight]) => sum + weight, 0);
  const weightedFit = entries.reduce((sum, [trait, weight]) => sum + distro.traits[trait] * weight, 0);

  return totalWeight === 0 ? 0 : weightedFit / totalWeight;
};

const swipeScore = (distroId: string, input: MatchInput) => {
  const swipe = input.swipes.find((item) => item.distroId === distroId);
  if (!swipe) return 0;
  if (swipe.choice === "date") return 9;
  if (swipe.choice === "maybe") return 5;
  return -16;
};

const trialScore = (distroId: string, input: MatchInput) => {
  const trial = input.trials.find((item) => item.distroId === distroId);
  if (!trial) return 0;

  return trial.comfort * 1.7 + trial.looks * 1.2 + trial.speed + trial.tomorrow * 2 - trial.confusion * 1.5;
};

const strongestReasons = (distro: DistroProfile, weights: TraitScores) =>
  (Object.keys(weights) as TraitKey[])
    .map((trait) => ({ trait, score: distro.traits[trait] * weights[trait] }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ trait }) => traitLabels[trait]);

const verdictFor = (score: number, confidence: number) => {
  if (score >= 88 && confidence >= 70) return "Daily driver material";
  if (score >= 74) return "Worth a real second date";
  if (score >= 62) return "Promising VM situationship";
  return "Fun story, risky commitment";
};

export const rankDistros = (input: MatchInput): MatchResult[] => {
  const weights = preferenceWeights(input);
  const seenSignals = input.swipes.length + input.preferences.length + input.trials.length * 2;

  return distros
    .map((distro) => {
      const score = clamp(
        distro.baseline * 4 + preferenceScore(distro, weights) * 5 + swipeScore(distro.id, input) + trialScore(distro.id, input) - distro.friction * 1.6,
        0,
        99,
      );
      const confidence = clamp(35 + seenSignals * 7 + (input.videoMode ? 8 : 0), 0, 96);

      return {
        distro,
        score,
        confidence,
        verdict: verdictFor(score, confidence),
        reasons: strongestReasons(distro, weights),
      };
    })
    .sort((a, b) => b.score - a.score);
};

export const finalistsFor = (input: MatchInput, count = 3) => rankDistros(input).slice(0, count);
