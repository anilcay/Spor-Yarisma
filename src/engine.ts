// Yarışmanın kuralları. Ekranla ilgili hiçbir şey bilmez, bu yüzden tek başına test edilir.
import type { Question, Sport, Tier } from './questions.ts';

export type Rng = () => number;

export const PRIZES = [
  1_000, 2_000, 3_000, 5_000, 10_000,
  20_000, 30_000, 50_000, 75_000, 100_000,
  150_000, 250_000, 400_000, 600_000, 1_000_000,
] as const;
export const LEVELS = PRIZES.length;
/** Baraj olan soruların sırası (0'dan başlar): 5. ve 10. soru. */
export const SAFE_LEVELS: readonly number[] = [4, 9];
/** Tribünün doğru şıkkı öne çıkarma olasılığı, zorluğa göre. */
const CROWD_ACCURACY: Record<Tier, number> = { 1: 0.95, 2: 0.8, 3: 0.6 };
const SECONDS: Record<Tier, number> = { 1: 30, 2: 45, 3: 60 };

export interface Round {
  question: Question;
  options: string[];
  correct: number;
  removed: boolean[];
  votes: number[] | null;
}

export interface Run {
  /** Sıradaki sorunun sırası; aynı zamanda doğru cevap sayısı. */
  level: number;
  round: Round;
  redCard: boolean;
  crowd: boolean;
  revived: boolean;
  used: string[];
  sports: Sport[];
}

export const tierOf = (level: number): Tier => (level < 5 ? 1 : level < 10 ? 2 : 3);
export const secondsFor = (level: number): number => SECONDS[tierOf(level)];
/** Çekilen oyuncunun puanı: son doğru cevabın değeri. */
export const bankedScore = (level: number): number => (level > 0 ? PRIZES[level - 1]! : 0);
/** Elenen oyuncunun puanı: geçtiği son baraj. */
export const safeScore = (level: number): number => {
  const passed = SAFE_LEVELS.filter((s) => s < level).at(-1);
  return passed === undefined ? 0 : PRIZES[passed]!;
};

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/** Yeni soruları ve bu yarışmada az çıkan sporları öne alır. */
export function pickQuestion(
  pool: readonly Question[],
  level: number,
  run: Pick<Run, 'used' | 'sports'>,
  seen: readonly string[],
  rng: Rng,
): Question {
  const all = pool.filter((q) => q.tier === tierOf(level) && !run.used.includes(q.id));
  const fresh = all.filter((q) => !seen.includes(q.id));
  const candidates = fresh.length > 0 ? fresh : all;
  const last = run.sports.at(-1);
  const cost = (q: Question) =>
    run.sports.filter((s) => s === q.sport).length + (q.sport === last ? 100 : 0);
  const best = Math.min(...candidates.map(cost));
  const pickable = candidates.filter((q) => cost(q) === best);
  return pickable[Math.floor(rng() * pickable.length)]!;
}

function dealRound(question: Question, rng: Rng): Round {
  const options = shuffle([question.answer, ...question.wrong], rng);
  return {
    question,
    options,
    correct: options.indexOf(question.answer),
    removed: [false, false, false, false],
    votes: null,
  };
}

function deal(run: Omit<Run, 'round'>, pool: readonly Question[], seen: readonly string[], rng: Rng): Run {
  const q = pickQuestion(pool, run.level, run, seen, rng);
  return { ...run, round: dealRound(q, rng), used: [...run.used, q.id], sports: [...run.sports, q.sport] };
}

export const newRun = (pool: readonly Question[], seen: readonly string[], rng: Rng): Run =>
  deal({ level: 0, redCard: true, crowd: true, revived: false, used: [], sports: [] }, pool, seen, rng);

export const advance = (run: Run, pool: readonly Question[], seen: readonly string[], rng: Rng): Run =>
  deal({ ...run, level: run.level + 1 }, pool, seen, rng);

/** Reklamla dönüş: aynı basamak, yeni soru. Kullanılmış jokerler geri gelmez. */
export function revive(run: Run, pool: readonly Question[], seen: readonly string[], rng: Rng): Run {
  if (run.revived) throw new Error('Geri dönüş hakkı yarışmada bir kez kullanılır');
  return deal({ ...run, revived: true }, pool, seen, rng);
}

export function applyRedCard(run: Run, rng: Rng): Run {
  if (!run.redCard) return run;
  const wrong = [0, 1, 2, 3].filter((i) => i !== run.round.correct);
  const out = shuffle(wrong, rng).slice(0, 2);
  const removed = run.round.removed.map((_, i) => out.includes(i));
  return { ...run, redCard: false, round: { ...run.round, removed } };
}

export function applyCrowd(run: Run, rng: Rng): Run {
  if (!run.crowd) return run;
  const { correct, removed, question } = run.round;
  const alive = [0, 1, 2, 3].filter((i) => !removed[i]);
  const wrong = alive.filter((i) => i !== correct);
  const leader =
    rng() < CROWD_ACCURACY[question.tier] ? correct : wrong[Math.floor(rng() * wrong.length)]!;

  const weights = alive.map((_, i) => (i === 0 ? 1.4 + rng() : 0.2 + rng())).sort((a, b) => b - a);
  const total = weights.reduce((a, b) => a + b, 0);
  const shares = weights.map((w) => Math.floor((w / total) * 100));
  shares[0]! += 100 - shares.reduce((a, b) => a + b, 0);
  if (shares[0] === shares[1]) {
    shares[0]! += 1;
    shares[1]! -= 1;
  }

  const order = [leader, ...shuffle(alive.filter((i) => i !== leader), rng)];
  const votes = [0, 0, 0, 0];
  order.forEach((option, i) => (votes[option] = shares[i]!));
  return { ...run, crowd: false, round: { ...run.round, votes } };
}
