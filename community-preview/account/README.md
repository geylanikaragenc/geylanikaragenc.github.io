# Geylani Karagenç · Topluluk (izole taslak)

## Çalıştırma

- Node 22.12+ ve npm ile `npm ci`, `npm test`, `npm run build`.
- Yapı varsayılan olarak **kapalıdır**. Geçerli güvenli Supabase URL ve publishable key ile birlikte `VITE_COMMUNITY_ON=true` gerekir. Hesap alanı bağımsız bir HTTPS kökenine, ayrı bir Supabase projesine kurulmalıdır; bu taslak portföye kendiliğinden hiçbir giriş formu eklemez.
- Kaynağı incelemek için `npm run dev`. Test ortamı: `VITE_COMMUNITY_ON=true VITE_COMMUNITY_URL=https://example.supabase.co VITE_COMMUNITY_PUBLISHABLE_KEY=sb_publishable_example npm run dev -- --host 127.0.0.1 --port 19144`; ikinci terminalde `node qa/browser.mjs`. İhtiyaç halinde `CHROMIUM_BINARY` tanımlayın. Testte tüm uzak HTTP çağrıları yakalanır; gerçek e-posta yoktur.
- Varsayılan kapalı pakette test ortamı URL'si, gerçek anahtar veya gerçek e-posta kullanılmaz. Üretim paketine yalnızca frontend için tasarlanmış `sb_publishable_…` anahtarı verin.

## Hesap modeli

Parmak izi portföy animasyonudur, biyometri toplamaz ve hesap kimliğini doğrulamaz. Ayrı hesap ekranı misafir dönüşünü her zaman sunar. Ad/soyad sadece Auth kullanıcısının özel metadata alanına, e-posta ve şifre yalnızca Supabase Auth'a gider. Topluluk için ayrı, isteğe bağlı görünen ad ve rastgele davet kimliği vardır. Tarayıcıda şifreler, OTP, ad veya oturum için Web Storage kullanılmaz; sayfa kapandığında/yenilendiğinde giriş gerekir. IP/cihaz eşleştirme yoktur. Kullanıcı metinleri HTML olarak yorumlanmaz.

## Canlıya almadan önce

1. Ayrı Supabase projesinde backend taslağı ve sınama senaryoları: `/tmp/gk-community-backend`. API, üyelik yetkisini doğrulanmış e-postaya ve RLS'ye bağlamalıdır. Auth ayarlarında e-posta onayı etkin, anonim giriş kapalı, e-posta onay şablonunda `{{ .Token }}`, yönetilen şifre kuralları ve hız limitleri gerekir. SMTP ve gönderen alan adı doğrulanmadan, gerçek OTP teslim edilip test edilmeden açmayın.
2. Ayrı HTTPS uygulaması üzerinde HTTP güvenlik başlıklarını kurun: `default-src 'self'`, `script-src 'self'`, `style-src 'self'`, `connect-src 'self' https://<ALLOWED>.supabase.co`, `frame-ancestors 'none'`, `base-uri 'none'`, `form-action 'self'`, `object-src 'none'`; HSTS/referrer policy ve doğru MIME tiplerini ekleyin. Herhangi bir analiz aracı eklemeden önce kapsam ve veri saklama politikasını ayrıca gözden geçirin.
3. Portföyde parmak izi animasyonunu misafir kullanımından ayırın ve test edilen ayrı adrese bir hesap bağlantısı koyun. Bağlantı henüz eklenmedi.
4. `public/public-posts.json` boş başlar. Yalnızca mevcut herkese açık Blog **yazıları** (not/draft değil) için `[{ "id":"mevcut-yazi-id", "title":"Görünen başlık" }]` biçiminde gözden geçirilmiş katalog içe aktarın. Aynı kimlikler backend'de `community_private.public_post_refs` izin listesine güvenilen işlemle eklenmeli; yayın kaldırılmışsa ikisinden de çıkarılmalı. Site rotası `/#yazi-<id>`; kullanıcıdan gelen URL girilmez. Mesaj gönderimi izin listesini backend'de doğrular.
5. Skor ve başarım ekranı mevcut hesap kayıtlarını okur; portföy oyunlarının sonuçları bu uygulamaya gönderilmez. Şimdiki çevrim dışı skorları aktarmak ve tarayıcıda hesap ayarlarını eşlemek ayrı entegrasyondur. Rekabetçi sıralama için istemciye verilen skora güvenilmemeli.
6. Parola kurtarma, hesap silme/veri dışa aktarma, şikâyet/moderasyon, bağlantı sınırları ve üretim işletim süreçleri ayrıca tamamlanmalı. Engelleme mevcut, gerçek SMTP/production RLS, cihaz matrisi ve saldırı dışı uçtan uca doğrulama burada yapılmadı.

## Doğrulama sonucu

4 API sözleşme testi, üretim derlemesi ve Chromium 320 px akış testi başarılı. Kapalı derlemede giriş formu çıkmadığı da Chromium ile doğrulandı. Gerçek bir e-posta, hesap, veritabanı veya canlı yayına dokunulmadı.

Yerel Mailpit doğrulama işlemi için kardeş backend klasöründe Supabase CLI ile yerel altyapıyı başlat. Bu uygulamanın .env.local dosyasında VITE_COMMUNITY_ON=true ve VITE_COMMUNITY_URL=http://127.0.0.1:54321 kullan; VITE_COMMUNITY_PUBLISHABLE_KEY değerine supabase status çıktısındaki yerel publishable anahtarı yaz. Loopback yalnızca Vite geliştirme modunda kabul edilir. Barındırılan üyelik ayrı Supabase projesini ve doğrulanmış göndereni gerektirir.
