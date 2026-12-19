# Spotify kitaplığı (varsayılan kapalı)

Bu ekran Spotify için kayıtlı parçaları, albümleri ve çalma listelerini yalnızca okur. Yerel portföy misafir adı veya Supabase hesabı ile otomatik olarak bir bağ kurmaz. Spotify hesabı her kullanıcının kendi rızasıyla yetkilendirilir.

- Developer Dashboard'da ayrı Spotify uygulamasının redirect URI listesine bu HTTPS ortamdaki tam `/spotify-kitaplik/` adresini ekle. Yalnızca uygulamanın yayımlanabilir Client ID'sini `config.js` içine ekle; secret, erişim anahtarı ve kullanıcı listesi koyma.
- Spotify Personal katmanı uygulama sahibinin Premium hesabı ve sınırlı kullanıcı listesi içindir. Her ziyaretçiye sunmak, kayıtlı işletme ve Spotify'ın Business onayını gerektirir. Onay doğrulanmadan canlı sitede etkinleştirme.
- Token tarayıcı sekmesinin belleğindedir. Uygulama yalnızca okuma izinleri ister; kitaplık için cihazda geçmiş veya kopya tutmaz. İzin, Spotify hesabının uygulama ayarlarından da kaldırılabilir.
- Ekran etkinleştirilmeden siteye özel KVKK/alıcılara aktarım açıklaması güncellenmeli ve gerçek Spotify hesabıyla izin, 401/403/429, sayfalama ve bağlantıyı kesme doğrulanmalı.
- Kaynak: https://developer.spotify.com/personal/documentation/web-api/concepts/access-tiers
