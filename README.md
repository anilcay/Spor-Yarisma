# Spor Yarışma Programı

Sporist için tek kişilik spor bilgi yarışması. Kısa adı: `spor-yarisma-programi`.

15 soru, 4 şık, 1.000.000 puan. 5. ve 10. sorular baraj. Oyuncunun iki jokeri (Kırmızı Kart, Tribüne Sor) ve yarışma başına bir kez reklamla geri dönme hakkı var.

## Sporist'e koyma

```
npm install
npm run sporist
```

Komut oyunu derler ve `C:\Users\Win10\Desktop\Sporist\public\games\spor-yarisma-programi\` klasörüne koyar. Sporist başka yerdeyse:

```
npm run sporist -- "D:\klasor\Sporist"
```

Ana Sporist sohbetine yapıştırılacak mesaj:

```
Spor Yarışma Programı hazır, dosyaları Sporist'e kondu. Kısa adı: spor-yarisma-programi.
Oyun tek kişilik; maç sunucusu, oda ve maç sonucu bildirimi yok. game-servers klasörüne dosya koymaz, server/games.mjs listesine eklenmesi gerekmez.
1. src/lib/types.ts içindeki spor listesine "genel" ekle (oyun karma spor sorusu soruyor).
2. src/data/games.ts listesine oyunu tek kişilik (min 1, max 1) olarak ekle.
3. public/sporist-sdk.js dosyasına ödüllü reklam çağrısı ekle: Sporist.showRewardedAd() -> Promise<boolean>.
   Reklam sonuna kadar izlendiyse true, kapatıldıysa veya gösterilemediyse false dönsün.
4. Oyundaki src/sporist.ts dosyasının save(), load(), gameStart(), gameOver() kullanımını sporist-sdk.js ile karşılaştır.
```

## Reklam

Oyunun içinde reklam kodu yoktur (`src/ads.ts`). Oyuncu "Reklam izle, geri dön" düğmesine basınca:

| Durum | Ne olur |
|---|---|
| `Sporist.showRewardedAd()` `true` döner | Oyuncu aynı basamakta yeni soruyla devam eder |
| `false` döner, hata verir veya 3 dakika cevap gelmez | Hak yanmaz, oyuncu yeniden deneyebilir veya bitirebilir |
| Çağrı sitede yok | 5 saniyelik Sporist tanıtım ekranı çıkar |

Reklam sırasında oyunun sesi kapanır.

## Geliştirme

```
npm run dev     # tek başına açar, SDK gerekmez
npm test        # kurallar ve soru havuzu testleri
npm run build   # dist/ klasörüne tek başına çalışan sürüm
```

- `src/questions.ts`: 300 soru (her zorlukta 100). Yeni soru eklemek için aynı biçimde satır ekle; test dosyasındaki soru sayılarını da güncelle.
- `src/engine.ts`: puanlar, süreler, jokerler, soru seçimi.
- `src/main.ts`, `src/style.css`: ekranlar.

Sorularda gerçek kulüp, lig ve sporcu adı kullanılmaz; zamanla değişebilecek bilgiler sorulmaz.

## Kaynaklar ve lisanslar

- Yazı tipleri: Barlow ve Barlow Condensed (Jeremy Tribby), SIL Open Font License 1.1, `@fontsource` paketleriyle.
- Sesler: tarayıcıda kodla üretilir (`src/audio.ts`), ses dosyası yoktur.
- Görseller: stadyum arka planı ve kapak bu oyun için çizildi.
