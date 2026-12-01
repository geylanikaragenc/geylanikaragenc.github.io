/* Yetenekler. Her biri GitHub projelerinden, sertifikalardan ya da LinkedIn'den bir kanıta dayanır.
   s: 'used' (projede kullandım) | 'learning' (öğreniyorum) */
var SKILLS = [
  { cat: 'sec', icon: 'shield', items: [
    { n: { tr: 'Ağ güvenliği', en: 'Network security' }, s: 'learning', note: { tr: 'BTK Akademi Ağ Temelleri sertifikası', en: 'BTK Academy Network Fundamentals certificate' } },
    { n: { tr: 'Saldırı ve savunma temelleri', en: 'Attack and defense basics' }, s: 'learning', note: { tr: 'BTK Akademi Siber Güvenliğe Giriş sertifikası', en: 'BTK Academy Intro to Cybersecurity certificate' } },
    { n: { tr: 'Wireshark', en: 'Wireshark' }, s: 'learning', note: { tr: 'Trafik ve paket analizi çalışıyorum', en: 'Practising traffic and packet analysis' } },
    { n: { tr: 'Nmap', en: 'Nmap' }, s: 'learning', note: { tr: 'Port ve servis taramaları çalışıyorum', en: 'Practising port and service scans' } },
    { n: { tr: 'Linux', en: 'Linux' }, s: 'learning', note: { tr: 'Bölüm derslerim ve kendi çalışmalarım', en: 'Coursework and self-study' } },
    { n: { tr: 'Kriptografi', en: 'Cryptography' }, s: 'used', note: { tr: 'Argon2 ve cryptography ile parola kasası ve dijital iz uygulamaları', en: 'Password vault and digital-trace apps with Argon2 and cryptography' } },
    { n: { tr: 'Güvenli web geliştirme', en: 'Secure web development' }, s: 'used', note: { tr: 'Helmet, istek sınırlama, JWT ve bcrypt: TablePay, CybSec, M&H Hotel', en: 'Helmet, rate limiting, JWT and bcrypt: TablePay, CybSec, M&H Hotel' } },
    { n: { tr: 'Kod güvenlik taraması', en: 'Code security scanning' }, s: 'used', note: { tr: 'Bandit ve pip-audit ile 7 güvenlik uygulamamın test hattı', en: 'Bandit and pip-audit in the test pipeline of my 7 security apps' } },
    { n: { tr: 'Oltalama tespiti', en: 'Phishing detection' }, s: 'used', note: { tr: 'Tarayıcı eklentili oltalama tespit uygulaması', en: 'Phishing detection app with a browser extension' } },
    { n: { tr: 'Log analizi', en: 'Log analysis' }, s: 'used', note: { tr: 'Windows olay günlüklerini okuyan SOC uygulaması', en: 'SOC app that ingests Windows event logs' } }
  ] },
  { cat: 'dev', icon: 'code', items: [
    { n: { tr: 'Python', en: 'Python' }, s: 'used', note: { tr: '7 masaüstü siber güvenlik uygulaması (Tkinter, unittest)', en: '7 desktop security apps (Tkinter, unittest)' } },
    { n: { tr: 'JavaScript', en: 'JavaScript' }, s: 'used', note: { tr: 'TablePay, CybSec ve restoran siteleri', en: 'TablePay, CybSec and the restaurant sites' } },
    { n: { tr: 'TypeScript', en: 'TypeScript' }, s: 'used', note: { tr: 'StudySystem ve M&H Hotel', en: 'StudySystem and M&H Hotel' } },
    { n: { tr: 'Node.js + Express', en: 'Node.js + Express' }, s: 'used', note: { tr: 'TablePay, CybSec ve M&H Hotel API', en: 'TablePay, CybSec and the M&H Hotel API' } },
    { n: { tr: 'React + Next.js', en: 'React + Next.js' }, s: 'used', note: { tr: 'M&H Hotel web sitesi ve yönetim paneli', en: 'M&H Hotel website and admin panel' } },
    { n: { tr: 'HTML + CSS', en: 'HTML + CSS' }, s: 'used', note: { tr: '20 restoran sitesi ve bu site', en: '20 restaurant sites and this one' } },
    { n: { tr: 'Zod doğrulama', en: 'Zod validation' }, s: 'used', note: { tr: 'StudySystem ve M&H Hotel API girişleri', en: 'StudySystem and M&H Hotel API inputs' } },
    { n: { tr: 'C', en: 'C' }, s: 'learning', note: { tr: 'Bölüm derslerim', en: 'Coursework' } }
  ] },
  { cat: 'ops', icon: 'stack', items: [
    { n: { tr: 'PostgreSQL + Prisma', en: 'PostgreSQL + Prisma' }, s: 'used', note: { tr: 'M&H Hotel ve StudySystem', en: 'M&H Hotel and StudySystem' } },
    { n: { tr: 'Redis', en: 'Redis' }, s: 'used', note: { tr: 'M&H Hotel API', en: 'M&H Hotel API' } },
    { n: { tr: 'SQLite', en: 'SQLite' }, s: 'used', note: { tr: 'CybSec', en: 'CybSec' } },
    { n: { tr: 'Firebase', en: 'Firebase' }, s: 'used', note: { tr: 'TablePay sipariş ve ödeme verisi', en: 'TablePay order and payment data' } },
    { n: { tr: 'Docker Compose', en: 'Docker Compose' }, s: 'used', note: { tr: 'M&H Hotel için PostgreSQL ve Redis', en: 'PostgreSQL and Redis for M&H Hotel' } },
    { n: { tr: 'Git + GitHub', en: 'Git + GitHub' }, s: 'used', note: { tr: 'Tüm projelerim ve bu sitenin blogu', en: 'All my projects and this site\'s blog' } },
    { n: { tr: 'iyzico entegrasyonu', en: 'iyzico integration' }, s: 'used', note: { tr: 'TablePay ödeme akışı ve 3D Secure', en: 'TablePay checkout and 3D Secure' } },
    { n: { tr: 'Cloudflare Tunnel', en: 'Cloudflare Tunnel' }, s: 'used', note: { tr: 'Restoranlara anında demo linki', en: 'Instant demo links for restaurants' } },
    { n: { tr: 'Windows paketleme', en: 'Windows packaging' }, s: 'used', note: { tr: 'Güvenlik uygulamalarının .exe derlemeleri ve PowerShell kurulumları', en: '.exe builds and PowerShell installers for the security apps' } }
  ] }
];
if (typeof module !== 'undefined') module.exports = SKILLS;
