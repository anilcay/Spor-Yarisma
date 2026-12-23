// Oyunu derler ve Sporist'in oyun klasörüne koyar.
// Kullanım: npm run sporist                      (varsayılan Sporist klasörü)
//           npm run sporist -- "D:\baska\Sporist" (başka bir klasör)
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const SLUG = 'spor-yarisma-programi';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const site = resolve(process.argv[2] ?? process.env.SPORIST_DIR ?? 'C:\\Users\\Win10\\Desktop\\Sporist');
const games = join(site, 'public', 'games');

if (!existsSync(join(site, 'public'))) {
  console.error(`Sporist klasörü bulunamadı: ${site}`);
  console.error('Doğru yolu şöyle ver: npm run sporist -- "C:\\...\\Sporist"');
  process.exit(1);
}

await build({ root, mode: 'sporist', configFile: join(root, 'vite.config.ts') });

// Yalnızca bu oyunun kendi klasörü yenilenir.
const target = join(games, SLUG);
rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
cpSync(join(root, 'dist-sporist'), target, { recursive: true });
cpSync(join(root, 'game.json'), join(target, 'game.json'));
console.log(`\nOyun Sporist'e kondu: ${target}`);
