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

Oyun 24 Aralık 2026'da sitenin "Tek kişilik" bölümüne eklendi. Maç sunucusu ve odası yoktur. Siteyle konuşan tek dosya `src/sporist.ts`; sitede kayıt yalnızca `Sporist.save()` ve `load()` ile tutulur. `game.json` içindeki `portrait: true`, telefonda dik de oynanabildiğini söyler.

`Sporist.showRewardedAd()` çağrısı sitede henüz yok; o eklenene kadar Sporist tanıtım ekranı çıkar.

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
