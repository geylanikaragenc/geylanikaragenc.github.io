# Topluluk ve üyelik: staging incelemesi

Bu dizin bağımsız bir hesap uygulaması ve ayrı bir Supabase projesi için kurulmamış veritabanı taslağıdır. GitHub Pages yayın dalına birleştirmeyin. Portföydeki misafir deneyimi ve yazı sahibinin mevcut yayınlama terminali değişmez.

**Hazır:** kayıt / e-posta kodu / parola girişi, özel kullanıcı ayarları, görünen ad, bağlantı istekleri, özel mesaj ve onaylı genel yazı referansları; ayrı veri tabloları ve erişim politikaları. Parola işlemleri Supabase Auth SDK'ya bırakılır. Varsayılan build, güvenli yapılandırma belirtilmeden hesap formunu etkinleştirmez.

**Yayın kapısı:** (1) yeni, izole Supabase ortamı ve doğru yayınlanabilir anahtar; (2) doğrulanmış gönderici ve özel SMTP; (3) ekip dışı adreste gerçek kod ve hesap kurtarma testi; (4) ayrı HTTPS uygulama konumu ve portföyden güvenli bağlantı; (5) mevcut tablet oyunlarının kişisel skora/başarıma yazma entegrasyonu ve moderasyon/hesap silme akışı; (6) gerçek API'de üye/üye dışı erişim ve yük testleri. Katalog varsayılan olarak boştur; yalnızca gerçekten kamuya açık blog yazıları eklenir.

Yerel testler kurgusal hesaplar kullanır. Canlıya migration uygulanmadı; hiçbir gerçek e-posta gönderilmedi.
