import './style.css';
import { showRewardedAd } from './ads.ts';
import { setMuted, sfx, unlock } from './audio.ts';
import {
  LEVELS, PRIZES, SAFE_LEVELS, advance, applyCrowd, applyRedCard, bankedScore, newRun, revive, safeScore, secondsFor,
  type Run,
} from './engine.ts';
import { drawLed } from './led.ts';
import { QUESTIONS } from './questions.ts';
import { load, notify, save, type SaveData } from './sporist.ts';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const points = (n: number) => n.toLocaleString('tr-TR');
const LETTERS = ['A', 'B', 'C', 'D'];
/** Son kaç soru "yeni görüldü" sayılsın (havuzun yarısı). */
const SEEN_LIMIT = 150;

let data: SaveData = { best: 0, muted: false, seen: [] };
let run: Run;
let selected: number | null = null;
/** Yalnızca 'asking' iken oyuncu bir şey yapabilir. */
let phase: 'idle' | 'asking' | 'locked' = 'idle';
let ticker = 0;
let deadline = 0;

// ---------- Kurulum ----------

const optionButtons = LETTERS.map((letter, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'option';
  button.innerHTML =
    '<span class="votes"></span>' +
    `<span class="jersey"><svg viewBox="0 0 40 36" aria-hidden="true"><path d="M13 2 2 8l4 9 5-2v19h18V15l5 2 4-9-11-6c-2 4-12 4-14 0z"/></svg><b>${letter}</b></span>` +
    '<span class="option-text"></span><span class="percent"></span>';
  button.addEventListener('click', () => (selected === i ? lockIn() : select(i)));
  $('options').append(button);
  return button;
});

const rungs = PRIZES.map((prize, i) => {
  const li = document.createElement('li');
  li.innerHTML = `<span>${i + 1}</span><b>${points(prize)}</b>`;
  li.style.setProperty('--step', String(i));
  if (SAFE_LEVELS.includes(i) || i === LEVELS - 1) li.classList.add('safe');
  $('ladder').prepend(li);
  return li;
});

function show(screen: 'start' | 'game' | 'result'): void {
  for (const id of ['start', 'game', 'result']) $(id).hidden = id !== screen;
}

function toast(text: string): void {
  const el = $('toast');
  el.textContent = text;
  el.classList.remove('show');
  void el.offsetWidth; // Canlandırma baştan başlasın
  el.classList.add('show');
}

// ---------- Soru ----------

function render(): void {
  const { round, level } = run;
  drawLed($('number'), String(level + 1));
  drawLed($('worth'), points(PRIZES[level]!));
  $('sport').textContent = round.question.sport;
  $('text').textContent = round.question.text;

  optionButtons.forEach((button, i) => {
    const vote = round.votes?.[i];
    button.className = 'option';
    button.classList.toggle('removed', round.removed[i]);
    button.classList.toggle('selected', selected === i);
    button.disabled = phase !== 'asking' || round.removed[i]!;
    button.setAttribute('aria-pressed', String(selected === i));
    button.querySelector('.option-text')!.textContent = round.options[i]!;
    const showVote = vote !== undefined && !round.removed[i];
    button.querySelector('.percent')!.textContent = showVote ? `%${vote}` : '';
    button.querySelector<HTMLElement>('.votes')!.style.width = showVote ? `${vote}%` : '0';
  });

  rungs.forEach((li, i) => {
    li.classList.toggle('done', i < level);
    li.classList.toggle('now', i === level);
    if (i === level) li.setAttribute('aria-current', 'step');
    else li.removeAttribute('aria-current');
  });

  const asking = phase === 'asking';
  $<HTMLButtonElement>('red-card').disabled = !asking || !run.redCard;
  $('red-card').classList.toggle('used', !run.redCard);
  $<HTMLButtonElement>('crowd').disabled = !asking || !run.crowd;
  $('crowd').classList.toggle('used', !run.crowd);
  $<HTMLButtonElement>('withdraw').disabled = !asking || level === 0;
  $<HTMLButtonElement>('confirm').disabled = !asking || selected === null;
}

function ask(): void {
  selected = null;
  phase = 'asking';
  data.seen = [...data.seen, run.round.question.id].slice(-SEEN_LIMIT);
  save(data);
  render();
  $('text').focus({ preventScroll: true });
  startTimer(secondsFor(run.level));
}

function startTimer(seconds: number): void {
  deadline = performance.now() + seconds * 1000;
  let shown = -1;
  const tick = () => {
    const left = Math.max(0, Math.ceil((deadline - performance.now()) / 1000));
    if (left === shown) return;
    shown = left;
    drawLed($('timer'), String(left).padStart(2, '0'));
    $('timer').classList.toggle('hurry', left <= 5);
    if (left > 0 && left <= 5) sfx.tick();
    if (left === 0) timeUp();
  };
  clearInterval(ticker);
  ticker = window.setInterval(tick, 100);
  tick();
}

function select(i: number): void {
  if (phase !== 'asking' || run.round.removed[i]) return;
  selected = i;
  sfx.select();
  render();
  optionButtons[i]!.focus({ preventScroll: true });
}

function timeUp(): void {
  clearInterval(ticker);
  $<HTMLDialogElement>('leave').close();
  // Şık seçip onaylamayı yetiştiremeyen oyuncunun seçimi geçerli sayılır.
  if (selected !== null) void lockIn();
  else void eliminate('Süre doldu');
}

async function lockIn(): Promise<void> {
  if (phase !== 'asking' || selected === null) return;
  phase = 'locked';
  clearInterval(ticker);
  sfx.lock();
  render();
  await wait(1100);

  const { correct } = run.round;
  if (selected !== correct) return eliminate('Yanlış cevap');

  optionButtons[correct]!.classList.add('correct');
  sfx.correct();
  const level = run.level;
  if (level === LEVELS - 1) {
    await wait(1600);
    return finish(PRIZES[level]!, LEVELS, 'champion');
  }
  toast(SAFE_LEVELS.includes(level) ? `Baraj geçildi: ${points(PRIZES[level]!)}` : 'Doğru!');
  await wait(1500);
  run = advance(run, QUESTIONS, data.seen, Math.random);
  ask();
}

// ---------- Elenme ve geri dönüş ----------

async function eliminate(reason: string): Promise<void> {
  phase = 'locked';
  render();
  if (selected !== null) optionButtons[selected]!.classList.add('wrong');
  optionButtons[run.round.correct]!.classList.add('correct');
  sfx.wrong();
  await wait(1700);

  const score = safeScore(run.level);
  if (run.revived) return finish(score, run.level, 'out', reason);

  $('out-title').textContent = reason;
  $('out-answer').textContent = `Doğru cevap: ${run.round.question.answer}`;
  $('out-offer').textContent =
    `Bir kez geri dönebilirsin. Reklamı sonuna kadar izle, ${run.level + 1}. basamakta yeni bir soruyla devam et.`;
  $('out-error').textContent = '';
  $('finish').textContent = `${points(score)} puanla bitir`;
  const dialog = $<HTMLDialogElement>('out');
  const watch = $<HTMLButtonElement>('watch');
  const end = $<HTMLButtonElement>('finish');

  end.onclick = () => {
    dialog.close();
    finish(score, run.level, 'out', reason);
  };
  watch.onclick = async () => {
    watch.disabled = end.disabled = true;
    $('out-error').textContent = '';
    setMuted(true);
    const watched = await showRewardedAd();
    setMuted(data.muted);
    watch.disabled = end.disabled = false;
    if (!watched) {
      $('out-error').textContent = 'Reklam tamamlanmadı. Yeniden deneyebilir ya da yarışmayı bitirebilirsin.';
      return;
    }
    dialog.close();
    run = revive(run, QUESTIONS, data.seen, Math.random);
    sfx.start();
    toast('Yarışmaya döndün');
    ask();
  };
  dialog.showModal();
  watch.focus();
}

// ---------- Sonuç ----------

function finish(score: number, correct: number, how: 'champion' | 'withdraw' | 'out', reason = ''): void {
  phase = 'idle';
  clearInterval(ticker);
  const record = score > data.best;
  if (record) {
    data.best = score;
    save(data);
  }
  $('result-reason').textContent = how === 'champion' ? 'On beşte on beş' : how === 'withdraw' ? 'Çekildin' : reason;
  $('result-title').textContent =
    how === 'champion' ? 'Şampiyon sensin!' : record ? 'Yeni rekorun!' : how === 'withdraw' ? 'Puanı cebe koydun' : 'Maç bitti';
  drawLed($('result-score'), points(score));
  $('result-detail').textContent =
    `${correct} doğru cevap` + (record ? '' : `, en iyi puanın ${points(data.best)}`);
  const confetti = $('confetti');
  confetti.replaceChildren();
  if (how === 'champion') {
    for (let i = 0; i < 70; i++) {
      const bit = document.createElement('i');
      bit.style.cssText = `left:${Math.random() * 100}%;animation-delay:${Math.random() * 2.5}s;--c:${i % 4};--r:${Math.random() * 720 - 360}deg`;
      bit.dataset.c = String(i % 4);
      confetti.append(bit);
    }
    sfx.champion();
  } else sfx.end();
  show('result');
  $('result-title').focus({ preventScroll: true });
  notify('gameOver');
}

function begin(): void {
  unlock();
  sfx.start();
  notify('gameStart');
  run = newRun(QUESTIONS, data.seen, Math.random);
  $('toast').classList.remove('show'); // önceki yarışmanın yazısı yeniden çıkmasın
  show('game');
  ask();
}

// ---------- Düğmeler ve klavye ----------

$('play').onclick = begin;
$('again').onclick = begin;
$('confirm').onclick = () => void lockIn();

function useRedCard(): void {
  if (phase !== 'asking' || !run.redCard) return;
  run = applyRedCard(run, Math.random);
  if (selected !== null && run.round.removed[selected]) selected = null;
  sfx.card();
  render();
}
function useCrowd(): void {
  if (phase !== 'asking' || !run.crowd) return;
  run = applyCrowd(run, Math.random);
  sfx.crowd();
  render();
}
$('red-card').onclick = useRedCard;
$('crowd').onclick = useCrowd;

$('withdraw').onclick = () => {
  if (phase !== 'asking') return;
  $('leave-text').textContent = `${points(bankedScore(run.level))} puanla ayrılırsın. Karar verirken süre işlemeye devam eder.`;
  $<HTMLDialogElement>('leave').showModal();
};
$('leave-no').onclick = () => $<HTMLDialogElement>('leave').close();
$('leave-yes').onclick = () => {
  $<HTMLDialogElement>('leave').close();
  if (phase === 'asking') finish(bankedScore(run.level), run.level, 'withdraw');
};

function applyMute(): void {
  setMuted(data.muted);
  $('mute').setAttribute('aria-pressed', String(data.muted));
  $('mute').title = data.muted ? 'Sesi aç' : 'Sesi kapat';
}
$('mute').onclick = () => {
  data.muted = !data.muted;
  applyMute();
  save(data);
};

// Elenme ve reklam pencereleri Esc ile kapanmaz; oyuncu bir düğme seçmeli.
for (const id of ['out', 'ad']) {
  $(id).addEventListener('cancel', (e) => e.preventDefault());
  $(id).addEventListener('keydown', (e) => e.key === 'Escape' && e.preventDefault());
}

addEventListener('keydown', (e) => {
  if (phase !== 'asking' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.querySelector('dialog[open]')) return;
  const key = e.key.toLocaleUpperCase('tr-TR');
  const index = LETTERS.includes(key) ? LETTERS.indexOf(key) : ['1', '2', '3', '4'].indexOf(key);
  if (index >= 0) select(index);
  else if (key === 'K') useRedCard();
  else if (key === 'T') useCrowd();
});

// ---------- Açılış ----------

data = await load();
applyMute();
drawLed($('best'), points(data.best));
show('start');
notify('ready');
