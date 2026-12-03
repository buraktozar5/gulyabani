# Gulyabani

Kuşbakışı 2D aksiyon-RPG (Phaser 3 + TypeScript + Vite, Android için Capacitor).

- **Web test sürümü:** https://buraktozar5.github.io/gulyabani/
- **Gizlilik politikası:** https://buraktozar5.github.io/gulyabani/privacy.html

## Klasör yapısı

```
src/
  config/   game.ts (çözünürlük, renkler) · balance.ts (denge) · juice.ts (oyun hissi) · ads.ts (reklam/IAP kimlikleri)
  core/     save (sürümlü kayıt) · i18n · ui · sfx · textures · safeArea
  i18n/     tr.ts · en.ts
  scenes/   Boot · Preload · Menu · Settings · Camp · Game · UI · LevelUp · GameOver
```

## Komutlar

```
npm ci
npm run dev      # yerel geliştirme
npm run build    # tip kontrolü + üretim derlemesi (dist/)
```

## Yayın

Her push'ta `.github/workflows/pages.yml` web sürümünü derler ve `gh-pages` dalına yayınlar.
