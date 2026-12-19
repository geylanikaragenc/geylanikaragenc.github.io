# Üyelik ve sosyal blog — ayrı staging taslağı

Bu migration yalnızca yeni, izole bir Supabase staging projesinde incelemek ve denemek içindir. Canlı portföye veya site sahibinin yayın sistemine bağlanmaz. Herhangi bir Supabase projesinde çalıştırılmadı. Özel mesajlar uygulama erişim kurallarıyla korunur; uçtan uca şifreleme veya anonimlik iddiası yoktur.

## İstemci sözleşmesi

- Supabase Auth gerçek ve doğrulanmış hesap kullanır. Misafir/pseudo-anonim Auth hesabı yetki vermez. SQL doğrulama, e-posta veya telefon onayı, anonim olmayan ve banlanmamış/silinmemiş Auth kaydı gerektirir; staging'de e-posta onayını açık tutun, anonim girişleri kapalı tutun ve yalnızca izinli redirect URL'leri kullanın. Bu taslak kendi parola/oturum sistemi kurmaz.
- `community_my_profile()` mevcut profil UUID'si veya null; `community_save_profile(p_display_name)` profil UUID'si döndürür. Üye dizininde yalnızca uygulamaya özgü UUID ve takma ad gösterilir; Auth UUID, e-posta ve gerçek ad için alan yoktur. Kullanıcıya tam ad, e-posta ya da telefon yazmamasını söyleyin. Dizin yalnızca profil açmış, doğrulanmış üyelere açılır.
- `community_relationship(p_action,p_peer)`: request, accept, decline, cancel, remove, block veya unblock; yalnızca alıcı kabul edebilir. Engelleme mevcut isteği/arkadaşlığı bitirir, iki yönlü görünürlüğü ve mesajlaşmayı durdurur. Engeli kaldırmak önceki arkadaşlığı yeniden açmaz. Yeni bir kabul yeni konuşma oluşturur.
- `community_send_message(p_peer,p_body,p_post_ref)`: yalnızca kabul edilmiş, bloklanmamış ilişkide metin ve/veya genel yazı kimliği. Dış URL veya site sahibinin taslak bilgilerini kabul etmez. İstemci `/#yazi-` + `encodeURIComponent(post_ref)` oluşturur. Başlıklar, profiller ve mesajlar arayüzde daima HTML olarak değil, metin olarak sunulmalı.
- `community_profiles(id,display_name)`, `community_relationships(id, requester, recipient, state, created_at)`, `community_blocks(blocker,blocked,created_at)`, `community_messages(id,relationship_id,sender,body,post_ref,created_at)`: sadece okuma; arkadaşlık ve mesaj yazımları RPC ile. Blok listesi yalnızca bloklayan kişiye görünür. Mesajları oda kimliğiyle filtreleyin ve sayfalayın.
- `community_settings(user_id,settings)`, `community_scores(user_id,game_key,score)`, `community_achievements(user_id,achievement_key,unlocked_at)`: RLS ile sahibine ait kayıtlar. İstemci skorları ve başarımları kullanıcı tarafından değiştirilebilir, güvenilir liderlik tablosu/ödül kaynağı değildir. Ayarlara sır, parola, autentikasyon anahtarı veya geçici ziyaretçi adı yazmayın.
- `community_private.public_post_refs`: başlangıçta boş. Yalnızca staging yöneticisi, gerçekten yayımlanmış yazı kimliklerini gözden geçirip ekler. Taslak/kaldırılan yazıyı eklemeyin; yayından kaldırırken katalogdan çıkarın. Geçmişte paylaşılmış referanslar otomatik olarak silinmez; hedef sayfa yayından kalkmışsa erişim vermemeli. Örnek test değeri canlı yazı değildir.
- `community_private` PostgREST **exposed schemas** listesine eklenmemeli. Web istemciye yalnızca staging publishable key verin; service_role/secret anahtarı, yönetici fonksiyonu ve Auth istekleri için sunucu kimlik bilgisini dağıtmayın.

## Yerel, sentetik test

`npm ci && node test.mjs`, gerçek PostgreSQL çalıştıran PGlite WASM ile örnek Auth tablosu ve sahte hesaplar kullanır. Gerçek proje, e-posta gönderimi, müşteri hesabı veya ücret yok. Yetki ve RLS kontrolü için anonim, doğrulanmamış ve yasaklı kullanıcılar; ayrı kişisel veriler; gönderenin kendi isteğini onaylayamaması; kabul öncesi mesaj yasağı; blok ve tekrar arkadaşlık; ilgisiz üçüncü kullanıcı; yalnız onaylı yazı referansı test edilir.

## Canlıya çıkış kapıları

Gerçek staging Supabase/Auth/PostgREST ile tekrar doğrulayın: e-posta doğrulaması, aynı origin/redirect, oturum kapatma ve iptal, API şemaları ve RLS, RLS performansı ve Security Advisor; paralel blok/mesaj işlemleri; ara yüz için mobil/klavye. Staging'de katalog ve hesap silme akışını doğrulayın ve ekip onayı olmadan üretime geçmeyin. İlk taslak moderasyon/şikâyet yönetimi, gelişmiş spam/flood koruması, teslim/okundu işaretleri, ekler, realtime, yasal metin ve bakım süreçlerini kapsamaz. Mesajlar arkadaşlık sona erince katılımcılara kapanır ama veritabanında tutulur; üretim öncesi süreli imha, destek erişimi, hesap silme ve veri saklama politikasına karar verilmeli. Katalogdan çıkarılan yazının daha önce paylaşılmış referansları da bu politikaya dahil edilmeli.

Resmi dayanak: [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Data API ve izinler](https://supabase.com/docs/guides/api/securing-your-api), [Anonim oturumlar](https://supabase.com/docs/guides/auth/anonymous-sign-ins).

### Yerel e-posta doğrulaması
Bu klasörde supabase start çalıştırıldığında supabase/config.toml otomatik doğrulama yerine 6 haneli, 10 dakikalık kayıt kodu ister. Varsayılan yerel Mailpit üzerinden mesajı gör: http://127.0.0.1:54324. İnternete gerçek e-posta gönderilmez. Bu yerel ayarları bağlantılı, canlı bir projeye topluca göndermeyin. Yalnızca ayrı üyelik projesinde Confirm email etkinleştirilmeli, doğrulanmış gönderen adresine ait özel SMTP güvenli şekilde eklenmeli ve Confirm signup şablonu burada bulunan HTML ile güncellenmelidir. Doğrulama bir test alıcısına gerçekten ulaşmadan ziyaretçilere açılmamalıdır.
