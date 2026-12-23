// Ödüllü reklam. Oyunun içinde reklam kodu yoktur; reklamı site gösterir.
//
// Site `Sporist.showRewardedAd()` çağrısını eklediğinde oyun onu kendiliğinden kullanır:
//   true  -> reklam sonuna kadar izlendi, oyuncu geri döner
//   false -> reklam kapatıldı veya gösterilemedi, geri dönüş hakkı yanmaz
// Çağrı yoksa 5 saniyelik Sporist tanıtım ekranı çıkar.
import { sdk } from './sporist.ts';

const HOUSE_SECONDS = 5;
/** Siteden bu sürede cevap gelmezse oyuncu bekleme ekranında kalmasın. */
const SITE_TIMEOUT_MS = 180_000;

export async function showRewardedAd(): Promise<boolean> {
  const site = sdk();
  if (typeof site?.showRewardedAd !== 'function') return showHouseAd();
  let timer = 0;
  try {
    const timeout = new Promise<false>((resolve) => {
      timer = window.setTimeout(() => resolve(false), SITE_TIMEOUT_MS);
    });
    return (await Promise.race([site.showRewardedAd(), timeout])) === true;
  } catch (e) {
    console.warn('Sporist.showRewardedAd', e);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

function showHouseAd(): Promise<boolean> {
  const dialog = document.querySelector<HTMLDialogElement>('#ad')!;
  const status = dialog.querySelector<HTMLElement>('#ad-status')!;
  const bar = dialog.querySelector<HTMLElement>('#ad-bar')!;
  const done = dialog.querySelector<HTMLButtonElement>('#ad-done')!;
  const cancel = dialog.querySelector<HTMLButtonElement>('#ad-cancel')!;

  return new Promise((resolve) => {
    let watched = 0;
    let last = performance.now();
    const draw = () => {
      const left = Math.ceil(HOUSE_SECONDS - watched / 1000);
      const complete = left <= 0;
      status.textContent = complete ? 'Tanıtım bitti.' : `Geri dönmene ${left} saniye`;
      bar.style.transform = `scaleX(${Math.min(1, watched / 1000 / HOUSE_SECONDS)})`;
      done.hidden = !complete;
      cancel.hidden = complete;
      if (complete) {
        clearInterval(tick);
        done.focus();
      }
    };
    // Sekme arkadayken süre işlemez.
    const tick = window.setInterval(() => {
      const now = performance.now();
      if (!document.hidden) watched += Math.min(now - last, 500);
      last = now;
      draw();
    }, 100);
    const finish = (result: boolean) => {
      clearInterval(tick);
      dialog.close();
      resolve(result);
    };
    done.onclick = () => finish(true);
    cancel.onclick = () => finish(false);
    dialog.showModal();
    draw();
  });
}
