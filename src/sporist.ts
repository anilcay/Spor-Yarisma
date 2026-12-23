// Sporist sitesiyle bağlantı. SDK yoksa (oyun tek başına açıldıysa) her şey yine çalışır.
interface SporistSdk {
  ready?(): unknown;
  gameStart?(): unknown;
  gameOver?(): unknown;
  save?(data: SaveData): unknown;
  load?(): unknown;
  /** Sitenin ekleyeceği çağrı: reklam sonuna kadar izlendiyse true döner. */
  showRewardedAd?(): Promise<boolean> | boolean;
}

declare global {
  interface Window {
    Sporist?: SporistSdk;
  }
}

export interface SaveData {
  best: number;
  muted: boolean;
  /** Son yarışmalarda çıkan sorular; hemen tekrar gelmesinler diye. */
  seen: string[];
}

const KEY = 'spor-yarisma-programi';
const EMPTY: SaveData = { best: 0, muted: false, seen: [] };

export const sdk = (): SporistSdk | undefined => window.Sporist;

/** Siteye haber verir. Sitedeki bir hata oyunu durdurmaz. */
export function notify(event: 'ready' | 'gameStart' | 'gameOver'): void {
  try {
    Promise.resolve(sdk()?.[event]?.()).catch((e) => console.warn(`Sporist.${event}`, e));
  } catch (e) {
    console.warn(`Sporist.${event}`, e);
  }
}

function parse(value: unknown): SaveData | null {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Partial<SaveData>;
  if (typeof v.best !== 'number' || !Number.isFinite(v.best)) return null;
  return {
    best: v.best,
    muted: v.muted === true,
    seen: Array.isArray(v.seen) ? v.seen.filter((s) => typeof s === 'string') : [],
  };
}

function loadLocal(): SaveData {
  try {
    return parse(JSON.parse(localStorage.getItem(KEY) ?? 'null')) ?? { ...EMPTY };
  } catch {
    return { ...EMPTY };
  }
}

export async function load(): Promise<SaveData> {
  try {
    const timeout = new Promise((resolve) => setTimeout(resolve, 1500));
    const remote = parse(await Promise.race([sdk()?.load?.(), timeout]));
    if (remote) return remote;
  } catch (e) {
    console.warn('Sporist.load', e);
  }
  return loadLocal();
}

export function save(data: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Gizli pencerede depolama kapalı olabilir; oyun kayıtsız sürer.
  }
  try {
    Promise.resolve(sdk()?.save?.(data)).catch((e) => console.warn('Sporist.save', e));
  } catch (e) {
    console.warn('Sporist.save', e);
  }
}
