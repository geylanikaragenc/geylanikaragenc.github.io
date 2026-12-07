/* Yetenekler. Her biri GitHub projelerinden, sertifikalardan ya da LinkedIn'den bir kanıta dayanır.
   s: 'used' (projede kullandım) | 'learning' (öğreniyorum) */
var SKILLS = [
  { cat: 'sec', icon: 'shield', items: [
    { n: { tr: 'Ağ güvenliği', en: 'Network security' }, s: 'used', note: { tr: 'Ağ Temelleri ve Ağ Güvenliği dersleri, BTK Akademi Ağ Temelleri sertifikası', en: 'Network Fundamentals and Network Security courses, BTK Academy Network Fundamentals certificate' } },
    { n: { tr: 'Saldırı ve savunma temelleri', en: 'Attack and defense basics' }, s: 'used', note: { tr: 'Siber Güvenlik Temelleri dersi, bu dönem Siber Saldırı Türleri ve Savunma Yöntemleri; BTK Akademi sertifikası', en: 'Cybersecurity Fundamentals course, this term Cyber Attack Types and Defence Methods; BTK Academy certificate' } },
    { n: { tr: 'Wireshark', en: 'Wireshark' }, s: 'learning', note: { tr: 'Trafik ve paket analizi çalışıyorum', en: 'Practising traffic and packet analysis' } },
    { n: { tr: 'Nmap', en: 'Nmap' }, s: 'learning', note: { tr: 'Port ve servis taramaları çalışıyorum', en: 'Practising port and service scans' } },
    { n: { tr: 'Linux', en: 'Linux' }, s: 'used', note: { tr: 'İşletim Sistemleri Yönetimi dersi ve kendi çalışmalarım', en: 'Operating Systems Administration course and self-study' } },
    { n: { tr: 'Güvenlik duvarı ve IDS/IPS', en: 'Firewalls and IDS/IPS' }, s: 'learning', note: { tr: 'Bu dönem aldığım Güvenlik Duvarları ve IDS/IPS Sistemleri dersi', en: 'Firewalls and IDS/IPS Systems course, this term' } },
    { n: { tr: 'Kriptografi', en: 'Cryptography' }, s: 'used', note: { tr: 'Argon2 ve cryptography ile parola kasası ve dijital iz uygulamaları; bu dönem Kriptografi Temelleri dersi', en: 'Password vault and digital-trace apps with Argon2 and cryptography; Fundamentals of Cryptography course this term' } },
    { n: { tr: 'Güvenli web geliştirme', en: 'Secure web development' }, s: 'used', note: { tr: 'Helmet, istek sınırlama, JWT ve bcrypt: TablePay, CybSec, M&H Hotel', en: 'Helmet, rate limiting, JWT and bcrypt: TablePay, CybSec, M&H Hotel' } },
    { n: { tr: 'Kod güvenlik taraması', en: 'Code security scanning' }, s: 'used', note: { tr: 'Bandit ve pip-audit ile 7 güvenlik uygulamamın test hattı', en: 'Bandit and pip-audit in the test pipeline of my 7 security apps' } },
    { n: { tr: 'Oltalama tespiti', en: 'Phishing detection' }, s: 'used', note: { tr: 'Tarayıcı eklentili oltalama tespit uygulaması; QuaTro Cyber Simulator\'da sahte SMS\'lerle oltalamayı öğreten görevler', en: 'Phishing detection app with a browser extension; QuaTro Cyber Simulator missions that teach smishing with fake texts' } },
    { n: { tr: 'Log analizi', en: 'Log analysis' }, s: 'used', note: { tr: 'Windows olay günlüklerini okuyan SOC uygulaması', en: 'SOC app that ingests Windows event logs' } },
    { n: { tr: 'KVKK ve güvenlik politikaları', en: 'Privacy law (KVKK) and security policy' }, s: 'used', note: { tr: 'QuaTro ve Codlab için aydınlatma metinleri ve kullanım koşulları; bu dönem Güvenlik Politikaları ve Yasal Mevzuat dersi', en: 'Privacy notices and terms for QuaTro and Codlab; Security Policies and Legislation course this term' } }
  ] },
  { cat: 'dev', icon: 'code', items: [
    { n: { tr: 'Python', en: 'Python' }, s: 'used', note: { tr: 'Programlama derslerim ve 7 masaüstü siber güvenlik uygulaması (Tkinter, unittest)', en: 'My programming courses and 7 desktop security apps (Tkinter, unittest)' } },
    { n: { tr: 'JavaScript', en: 'JavaScript' }, s: 'used', note: { tr: 'QuaTro Cyber Simulator, QuaTro Codlab, TablePay ve restoran siteleri', en: 'QuaTro Cyber Simulator, QuaTro Codlab, TablePay and the restaurant sites' } },
    { n: { tr: 'TypeScript', en: 'TypeScript' }, s: 'used', note: { tr: 'StudySystem ve M&H Hotel', en: 'StudySystem and M&H Hotel' } },
    { n: { tr: 'Node.js + Express', en: 'Node.js + Express' }, s: 'used', note: { tr: 'TablePay, CybSec ve M&H Hotel API', en: 'TablePay, CybSec and the M&H Hotel API' } },
    { n: { tr: 'React + Next.js', en: 'React + Next.js' }, s: 'used', note: { tr: 'M&H Hotel web sitesi ve yönetim paneli', en: 'M&H Hotel website and admin panel' } },
    { n: { tr: 'HTML + CSS', en: 'HTML + CSS' }, s: 'used', note: { tr: 'QuaTro Studio sitesi, 20 restoran sitesi ve bu site', en: 'The QuaTro Studio site, 20 restaurant sites and this one' } },
    { n: { tr: 'Three.js (3B)', en: 'Three.js (3D)' }, s: 'used', note: { tr: 'Codlab\'ın 3B maskotu Quatro ve 3B avatarlar', en: 'Codlab\'s 3D mascot Quatro and 3D avatars' } },
    { n: { tr: 'Blender', en: 'Blender' }, s: 'used', note: { tr: 'QuaTro Cyber Simulator\'ın 3B karakterleri', en: '3D characters of QuaTro Cyber Simulator' } },
    { n: { tr: 'Zod doğrulama', en: 'Zod validation' }, s: 'used', note: { tr: 'StudySystem ve M&H Hotel API girişleri', en: 'StudySystem and M&H Hotel API inputs' } },
    { n: { tr: 'C', en: 'C' }, s: 'used', note: { tr: 'Algoritma ve Programlamaya Giriş ve Bilgisayar Programlama dersleri', en: 'Introduction to Algorithms and Programming, and Computer Programming courses' } },
    { n: { tr: 'Yapay zekâ temelleri', en: 'AI basics' }, s: 'learning', note: { tr: 'Yapay Zekâ I ve II dersleri', en: 'Artificial Intelligence I and II courses' } }
  ] },
  { cat: 'ops', icon: 'stack', items: [
    { n: { tr: 'SQL', en: 'SQL' }, s: 'used', note: { tr: 'Veri Tabanı Yönetim Sistemleri dersi; Codlab\'ın Oracle ve SQL Server lablarını yazdım', en: 'Database Management Systems course; I wrote Codlab\'s Oracle and SQL Server labs' } },
    { n: { tr: 'Supabase', en: 'Supabase' }, s: 'used', note: { tr: 'Codlab: Google ile giriş, haftalık lig, bildirimler', en: 'Codlab: Google sign-in, weekly leagues, notifications' } },
    { n: { tr: 'PostgreSQL + Prisma', en: 'PostgreSQL + Prisma' }, s: 'used', note: { tr: 'M&H Hotel ve StudySystem', en: 'M&H Hotel and StudySystem' } },
    { n: { tr: 'Redis', en: 'Redis' }, s: 'used', note: { tr: 'M&H Hotel API', en: 'M&H Hotel API' } },
    { n: { tr: 'SQLite', en: 'SQLite' }, s: 'used', note: { tr: 'CybSec', en: 'CybSec' } },
    { n: { tr: 'Firebase', en: 'Firebase' }, s: 'used', note: { tr: 'TablePay sipariş ve ödeme verisi', en: 'TablePay order and payment data' } },
    { n: { tr: 'Docker Compose', en: 'Docker Compose' }, s: 'used', note: { tr: 'M&H Hotel için PostgreSQL ve Redis', en: 'PostgreSQL and Redis for M&H Hotel' } },
    { n: { tr: 'Git + GitHub', en: 'Git + GitHub' }, s: 'used', note: { tr: 'Tüm projelerim; QuaTro, Codlab ve bu site GitHub Pages\'te', en: 'All my projects; QuaTro, Codlab and this site run on GitHub Pages' } },
    { n: { tr: 'PWA ve Android (TWA)', en: 'PWA and Android (TWA)' }, s: 'used', note: { tr: 'QuaTro ve Codlab: çevrimdışı çalışma, Google Play paketi', en: 'QuaTro and Codlab: offline support, Google Play package' } },
    { n: { tr: 'iyzico entegrasyonu', en: 'iyzico integration' }, s: 'used', note: { tr: 'TablePay ödeme akışı ve 3D Secure', en: 'TablePay checkout and 3D Secure' } },
    { n: { tr: 'Cloudflare Tunnel', en: 'Cloudflare Tunnel' }, s: 'used', note: { tr: 'Restoranlara anında demo linki', en: 'Instant demo links for restaurants' } },
    { n: { tr: 'Windows paketleme', en: 'Windows packaging' }, s: 'used', note: { tr: 'Güvenlik uygulamalarının .exe derlemeleri ve PowerShell kurulumları', en: '.exe builds and PowerShell installers for the security apps' } }
  ] }
];
if (typeof module !== 'undefined') module.exports = SKILLS;
