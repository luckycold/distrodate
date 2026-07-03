export type TraitKey =
  | "easy"
  | "familiar"
  | "pretty"
  | "fast"
  | "stable"
  | "gaming"
  | "customizable"
  | "private"
  | "lowMaintenance"
  | "adventurous";

export type TraitScores = Record<TraitKey, number>;

export type LineageId = "debian" | "fedora" | "arch" | "independent" | "suse";

export type LineageInfo = {
  id: LineageId;
  label: string;
  blurb: string;
};

export type DistroProfile = {
  id: string;
  name: string;
  age: number;
  lineage: LineageId;
  hometown: string;
  tagline: string;
  bio: string;
  firstMessage: string;
  idealDate: string;
  says: string[];
  /** Meme / community one-liners — “what people say about them” */
  communityVibes: string[];
  easterEgg?: string;
  traits: TraitScores;
  friction: number;
  baseline: number;
};

export type SwipeChoice = "pass" | "maybe" | "date";

export type Swipe = {
  distroId: string;
  choice: SwipeChoice;
};

export type PreferenceAnswer = {
  trait: TraitKey;
  value: number;
};

export type TrialRating = {
  distroId: string;
  comfort: number;
  looks: number;
  speed: number;
  confusion: number;
  tomorrow: number;
};

export type MatchInput = {
  swipes: Swipe[];
  preferences: PreferenceAnswer[];
  trials: TrialRating[];
  videoMode?: boolean;
};

export type MatchResult = {
  distro: DistroProfile;
  score: number;
  confidence: number;
  verdict: string;
  reasons: string[];
};
