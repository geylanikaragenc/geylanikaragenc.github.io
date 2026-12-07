# geylanikaragenc.net

Kişisel site: sade HTML, CSS ve JavaScript. Hiçbir kurulum ya da kütüphane gerekmez. Yazı tipleri de sitenin içinde, dışarıya istek gitmez.

## Dosyalar

| Dosya | Ne işe yarar |
|---|---|
| `index.html` | Sayfanın kendisi |
| `css/style.css` | Görünüm |
| `css/fonts.css`, `fonts/` | Yazı tipleri (Chakra Petch, IBM Plex) |
| `js/i18n.js` | Türkçe ve İngilizce bütün metinler |
| `data/posts.json` | **Blog yazıları ve duyurular** (terminalden yazılır) |
| `js/blogstore.js`, `js/ghwriter.js` | Blog verisi ve GitHub'a yazma |
| `js/skills.js` | Yetenekler ve kanıtları |
| `js/courses.js` | Bölüm dersleri (bu dönem / tamamlanan); yeni dönemde buradan güncellenir |
| `js/markdown.js` | Yazıları biçimlendiren küçük çevirici |
| `js/network.js` | Girişteki canlı ağ animasyonu |
| `js/main.js` | Dil, açılış, blog çekmecesi, duyuru bandı, terminal, TablePay demosu, galeri, iletişim |
| `img/` | Restoran sitelerinin mobil önizlemeleri (`rs-*`), QuaTro Cyber Simulator (`qt-*`) ve QuaTro Codlab (`cl-*`) ekranları |
| `CNAME` | GitHub Pages için alan adı |

## Blog ve duyurular

Yazılar `data/posts.json` dosyasında durur. Elle düzenlemene gerek yok:

1. Sitenin adresinin sonuna `#terminal` ekleyip aç (ör. `https://geylanikaragenc.net/#terminal`). Bu sayfa hiçbir yerde bağlantı olarak görünmez.
2. GitHub erişim anahtarını yapıştır (Fine-grained token, yalnızca bu depo, Contents: Read and write). "Bu cihazda hatırla" işaretliyse anahtar sadece o cihazda saklanır.
3. Yazını yaz:
   - **Paylaş**: Blog'a tarih ve saatle eklenir. "Duyuru bandında da göster" işaretliyse üstteki banda da düşer; işaretli değilse bant "Yeni blog yazısı" diye duyurur.
   - **Sadece duyuru yap**: Yalnızca üstteki kayan banda düşer.
4. GitHub Pages siteyi yaklaşık 1 dakikada günceller. Eski paylaşımları aynı ekrandan silebilirsin.

Anahtarı kimseyle paylaşma. Bir yere sızdığını düşünürsen GitHub'da sil ve yenisini oluştur.

## geylanikaragenc.net'e yayınlamak (GitHub Pages, ücretsiz)

1. Alan adını bir kayıt firmasından al (ör. isimtescil, Natro, Namecheap).
2. GitHub'da yeni bir depo aç (ör. `geylanikaragenc.net`) ve bu klasördeki **her şeyi** depoya yükle (`index.html` en üst seviyede olmalı).
3. Depoda **Settings → Pages**: "Deploy from a branch", dal `main`, klasör `/ (root)`. Kaydet.
4. Aynı sayfada **Custom domain** kutusuna `geylanikaragenc.net` yaz ve kaydet (`CNAME` dosyası zaten hazır).
5. Alan adı firmanın DNS panelinde şu kayıtları ekle:
   - `@` için dört **A** kaydı: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - `www` için bir **CNAME** kaydı: `geylanikaragenc.github.io`
6. DNS'in yayılması 24 saate kadar sürebilir. Sonra aynı Pages sayfasında **Enforce HTTPS**'i işaretle.
