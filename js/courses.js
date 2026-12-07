/* Bölüm dersleri (İstanbul Aydın Üniversitesi, Siber Güvenlik önlisans).
   Ortak dersler (Atatürk İlkeleri, Türk Dili, İngilizce) i18n'deki crs.common satırında.
   el: seçmeli ders. Yeni dönem başlayınca NOW listesini DONE'a taşıyıp yeni dersleri NOW'a yazın. */
var COURSES = {
  now: [
    { c: 'SYA201', tr: 'Siber Saldırı Türleri ve Savunma Yöntemleri', en: 'Cyber Attack Types and Defence Methods' },
    { c: 'SYA203', tr: 'Kriptografi Temelleri', en: 'Fundamentals of Cryptography' },
    { c: 'SYA205', tr: 'Güvenlik Duvarları ve IDS/IPS Sistemleri', en: 'Firewalls and IDS/IPS Systems', el: 1 },
    { c: 'SYA207', tr: 'Güvenlik Politikaları ve Yasal Mevzuat', en: 'Security Policies and Legislation', el: 1 },
    { c: 'SYA209', tr: 'Veri Tabanı ve Yazılım Güvenliği', en: 'Database and Software Security', el: 1 },
    { c: 'YUM201', tr: 'Yerinde Uygulama II', en: 'On-site Practice II' }
  ],
  done: [
    { c: 'SYA101', tr: 'Algoritma ve Programlamaya Giriş', en: 'Introduction to Algorithms and Programming' },
    { c: 'SYA102', tr: 'Bilgisayar Programlama', en: 'Computer Programming' },
    { c: 'SYA103', tr: 'Bilgisayar Donanımı ve Yazılım Temelleri', en: 'Computer Hardware and Software Fundamentals' },
    { c: 'SYA104', tr: 'İşletim Sistemleri Yönetimi', en: 'Operating Systems Administration' },
    { c: 'SYA105', tr: 'Ağ Temelleri', en: 'Network Fundamentals' },
    { c: 'SYA106', tr: 'Ağ Güvenliği', en: 'Network Security' },
    { c: 'SYA107', tr: 'Siber Güvenlik Temelleri', en: 'Cybersecurity Fundamentals' },
    { c: 'SYA108', tr: 'Veri Tabanı Yönetim Sistemleri', en: 'Database Management Systems' },
    { c: 'YZA101', tr: 'Yapay Zekâ I', en: 'Artificial Intelligence I' },
    { c: 'YZA102', tr: 'Yapay Zekâ II', en: 'Artificial Intelligence II' },
    { c: 'YUM102', tr: 'Yerinde Uygulama I', en: 'On-site Practice I' }
  ],
  learned: ['C', 'Python', 'SQL', 'Linux', { tr: 'Ağ güvenliği', en: 'Network security' }, { tr: 'Yapay zekâ temelleri', en: 'AI basics' }]
};
if (typeof module !== 'undefined') module.exports = COURSES;
