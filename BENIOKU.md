# geylanikaragenc.com

Kişisel site: sade HTML, CSS ve JavaScript. Hiçbir kurulum ya da kütüphane gerekmez. Yazı tipleri de sitenin içinde, dışarıya istek gitmez.

## Dosyalar

| Dosya | Ne işe yarar |
|---|---|
| `index.html` | Sayfanın kendisi |
| `css/style.css`, `css/extras.css` | Görünüm (`extras.css`: Araçlar klasörü ve PDF çıktısı) |
| `css/fonts.css`, `fonts/` | Yazı tipleri (Chakra Petch, IBM Plex) |
| `js/i18n.js` | Türkçe ve İngilizce bütün metinler |
| `js/blogstore.js`, `js/passkey.js` | Blog verisi; yazılar Supabase'de durur, yazma yalnızca site sahibinin girişiyle |
| `data/posts.json` | Eski yazılar için yedek kaynak |
| `js/shell.js` | Araçlar klasörü: herkese açık terminal, mini CTF ve hızlı bakış |
| `js/daily.js` | Araçlar > Günün bulmacası: tarihten üretilen günlük bulmaca (Sezar, Base64, hex, ikilik, Mors, soru); seri tarayıcıda saklanır. Kelime ve soru eklemek için `WORDS` ve `TRIVIA` listeleri |
| `js/achv.js` | Araçlar > Başarımlar: 14 rozet (4 gizli), açılınca köşede bildirim; Konami kodu sürprizi. Kayıt yalnızca tarayıcıda (`gk.achv`). Yeni başarım için `LIST`e ekle, `ac.<id>` ve `ac.<id>.d` metinlerini iki dile yaz, `Achv.unlock(id)` çağır |
| `js/main.js` (tablet araması) | Tabletin ana ekranındaki arama kutusu: klasör, uygulama, oyun, ders, yetenek ve yazı adlarında arar; Türkçe harfler şapkasız da bulunur, ok tuşları ve Enter ile kullanılır. Eş anlamlılar `TQ_ALIAS` içinde |
| `js/settings.js` | Araçlar > Ayarlar: tema (koyu, açık, cihaza göre), tablet duvar kâğıdı (`gk_wall`, terminalde `wallpaper`), hareketi azalt, dil, bu tarayıcıdaki oyun verilerini silme. Tema `gk_theme` anahtarında; sınıfı sayfa çizilmeden `js/early.js` koyar |
| `css/light.css` | Açık tema: `html.light` altında renk değişkenleri ve koyu yüzeylerin açık karşılıkları. Terminal, oyunlar, telefonlar ve kilit ekranı "koyu ada" olarak koyu kalır; yeni bir koyu ekran eklersen oradaki listeye ekle |
| `.well-known/security.txt` | Güvenlik açığı bildirme iletişimi (RFC 9116); `Expires` tarihi dolmadan yenile |
| `gizli/` | Mini CTF bayraklarından biri (robots.txt'de bilerek gizlenmiş) |
| `tools/rss.cjs`, `.github/workflows/rss.yml` | RSS beslemesini (`feed.xml`) saatte bir yeniler |
| `tools/kontrol.cjs`, `.github/workflows/kontrol.yml` | Her güncellemede kırık bağlantı, eksik çeviri, tekrar eden id, CSP ihlali ve JS sözdizimi hatalarını arar (`node tools/kontrol.cjs`) |
| `sw.js` | Çevrimdışı destek: siteyi bir kez açan, bağlantı yokken de açabilir. Yalnızca `OWN` listesindeki klasörlere karışır (CodLab gibi başka depolar ve Supabase hep ağdan gelir); yeni bir üst klasör eklersen oraya da yaz, kontrol unutursan uyarır |
| `tools/cv.py`, `cv/`, `css/cv.css` | CV sayfaları (TR/EN) ve PDF'leri. İçeriği `tools/cv.py` içinde değiştir, sonra `python3 tools/cv.py` çalıştır (PDF için weasyprint gerekir). Telefon ve askerlik bilgisi bilerek yok. |
| `tools/projeler.js`, `projeler/`, `css/proje.css` | Her proje için TR/EN ayrıntı sayfası. Metinler `js/i18n.js`'ten okunur; metni orada değiştirip `node tools/projeler.js` çalıştır. Rol bilgisi yalnızca CV'deki bilgilerden. |
| `sertifika/` | BTK Akademi sertifika PDF'leri (Geylani'nin kendi gönderdiği). Doğrulama bağlantıları index.html ve `tools/cv.py` içinde. |
| `js/skills.js` | Yetenekler ve kanıtları |
| `js/courses.js` | Bölüm dersleri (bu dönem / tamamlanan); yeni dönemde buradan güncellenir |
| `js/markdown.js` | Yazıları biçimlendiren küçük çevirici; ```js, ```bash, ```sql, ```python, ```c, ```css, ```html bloklarını renkli gösterir. Tablette her yazıda okuma süresi, 3 ve daha çok ara başlıkta içindekiler çıkar |
| `js/network.js` | Girişteki canlı ağ animasyonu |
| `js/main.js` | Dil, açılış, blog çekmecesi, duyuru bandı, terminal, TablePay demosu, galeri, iletişim |
| `img/` | Restoran sitelerinin mobil önizlemeleri (`rs-*`), QuaTro Cyber Simulator (`qt-*`) ve QuaTro Codlab (`cl-*`) ekranları |
| `CNAME` | GitHub Pages için alan adı |

## Blog ve duyurular

1. Sitenin adresinin sonuna `#terminal` ekleyip aç (`https://geylanikaragenc.com/#terminal`) ya da tablette Blog klasöründeki kilitli uygulamaya dokun.
2. Şifrenle ya da kayıtlı parmak izinle gir. Şifre sunucuda yalnızca özet olarak saklanır; art arda yanlış denemelerde giriş bir süre kilitlenir.
3. Yazını yaz:
   - **Paylaş**: Blog'a tarih ve saatle eklenir. "Duyuru bandında da göster" işaretliyse üstteki banda da düşer.
   - **Sadece duyuru yap**: Yalnızca üstteki kayan banda düşer.
4. Yazı hemen görünür. Eski paylaşımları aynı ekrandan silebilirsin.

Şifreni kimseyle paylaşma.

## Mini CTF

Sitede `GK{...}` biçiminde altı bayrak saklı. Ziyaretçiler Araçlar klasöründeki terminalde `flag GK{...}` yazarak gönderir. `js/shell.js` bayrakları düz yazı olarak değil, SHA-256 özeti olarak tutar. Yeni bayrak eklemek için özetini `FLAGS` listesine ekle.

## Ziyaretçi testleri

`node tools/kontrol.cjs` kaynak denetimidir. Tarayıcı testi için:

```sh
npm ci --prefix tools
npm exec --prefix tools -- playwright install chromium --only-shell
npm test --prefix tools
```

Tarayıcı testi yerel bir statik sunucu kullanır. Masaüstü (1366 px) ve telefon (390 px) boyutlarında dil, CV, blog hatası/yeniden deneme, tablet akışı, TablePay, demo arşivi ve örnek profilleri kontrol eder. Ayrı bir senaryo çevrimdışı sayfanın doğru yanıtını ve başka uygulamaların önbelleğinin korunmasını kontrol eder.

## Yayın (GitHub Pages)

Site `main` dalından GitHub Pages ile yayınlanır ve `geylanikaragenc.com` alan adına bağlıdır (`CNAME`). `main`'e gönderilen her değişiklik yaklaşık bir dakikada canlıya çıkar.

DNS kayıtları:
- `@` için dört **A** kaydı: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
- `www` için bir **CNAME** kaydı: `geylanikaragenc.github.io`

Canlı yayın adımı (önce yayın onayı): **Settings → Pages → Enforce HTTPS** kutusunu aç. Bu, statik HTML ile yapılamayan sunucu yönlendirmesidir. Sonra `bash tools/https-kontrol.sh` çalıştır; HTTP ve www adresleri hem ana sayfada hem CV yolunda HTTPS ana alanına yönlenmeli. Kontrol başarısızsa DNS’i değiştirmeden önce Pages’in alan adı ve sertifika durumunu incele.
