/* Yetenekler. Teknik becerilerde ders ve proje örnekleri, ayrıca kişisel beceriler.
   s: 'used' (projede ya da derste) | 'learning' (öğreniyorum) | 'personal' (kişisel beceri) */
var SKILLS = [
  { cat: 'sec', icon: 'shield', items: [
    { n: { tr: 'Ağ güvenliği', en: 'Network security' }, s: 'used', note: { tr: 'Ağ Temelleri ve Ağ Güvenliği derslerini aldım. BTK Akademi Ağ Temelleri sertifikam var.', en: 'I took Network Fundamentals and Network Security courses and hold BTK Academy’s Network Fundamentals certificate.' } },
    { n: { tr: 'Saldırı ve savunma temelleri', en: 'Attack and defense basics' }, s: 'used', note: { tr: 'Siber Güvenlik Temelleri dersi, bu dönem Siber Saldırı Türleri ve Savunma Yöntemleri; BTK Akademi sertifikası', en: 'Cybersecurity Fundamentals course, this term Cyber Attack Types and Defence Methods; BTK Academy certificate' } },
    { n: { tr: 'Wireshark', en: 'Wireshark' }, s: 'learning', note: { tr: 'Ağ trafiğini ve paketleri Wireshark ile incelemeyi öğreniyorum.', en: 'I’m learning to inspect network traffic and packets with Wireshark.' } },
    { n: { tr: 'Nmap', en: 'Nmap' }, s: 'learning', note: { tr: 'Nmap ile port ve servis taramalarını öğreniyorum.', en: 'I’m learning to use Nmap for port and service scans.' } },
    { n: { tr: 'Linux', en: 'Linux' }, s: 'used', note: { tr: 'İşletim Sistemleri Yönetimi dersi ve kendi çalışmalarım', en: 'Operating Systems Administration course and self-study' } },
    { n: { tr: 'Güvenlik duvarı ve IDS/IPS', en: 'Firewalls and IDS/IPS' }, s: 'learning', note: { tr: 'Bu dönem Güvenlik Duvarları ve IDS/IPS Sistemleri dersini alıyorum.', en: 'I’m taking the Firewalls and IDS/IPS Systems course this term.' } },
    { n: { tr: 'Kriptografi', en: 'Cryptography' }, s: 'used', note: { tr: 'Argon2 ve cryptography ile parola kasası ve dijital iz uygulamaları; bu dönem Kriptografi Temelleri dersi', en: 'Password vault and digital-trace apps with Argon2 and cryptography; Fundamentals of Cryptography course this term' } },
    { n: { tr: 'Güvenli web geliştirme', en: 'Secure web development' }, s: 'used', note: { tr: 'Helmet, istek sınırlama, JWT ve bcrypt: TablePay, CybSec, M&H Hotel', en: 'Helmet, rate limiting, JWT and bcrypt: TablePay, CybSec, M&H Hotel' } },
    { n: { tr: 'Kod güvenlik taraması', en: 'Code security scanning' }, s: 'used', note: { tr: 'Bandit ve pip-audit ile 7 güvenlik uygulamamın test hattı', en: 'Bandit and pip-audit in the test pipeline of my 7 security apps' } },
    { n: { tr: 'Oltalama tespiti', en: 'Phishing detection' }, s: 'used', note: { tr: 'Tarayıcı eklentili oltalama tespit uygulaması; QuaTro Cyber Simulator\'da sahte SMS\'lerle oltalamayı öğreten görevler', en: 'Phishing detection app with a browser extension; QuaTro Cyber Simulator missions that teach smishing with fake texts' } },
    { n: { tr: 'Log analizi', en: 'Log analysis' }, s: 'used', note: { tr: 'SOC uygulamasında Windows olay günlüklerini okudum.', en: 'I used Windows event logs in a SOC application.' } },
    { n: { tr: 'KVKK ve güvenlik politikaları', en: 'Privacy law (KVKK) and security policy' }, s: 'used', note: { tr: 'QuaTro ve CodLab için aydınlatma metinleri ve kullanım koşulları; bu dönem Güvenlik Politikaları ve Yasal Mevzuat dersi', en: 'Privacy notices and terms for QuaTro and CodLab; Security Policies and Legislation course this term' } }
  ] },
  { cat: 'dev', icon: 'code', items: [
    { n: { tr: 'Python', en: 'Python' }, s: 'used', note: { tr: 'Python’ı programlama derslerimde ve yedi masaüstü siber güvenlik uygulamasında kullandım (Tkinter, unittest).', en: 'I used Python in programming courses and seven desktop security apps (Tkinter, unittest).' } },
    { n: { tr: 'JavaScript', en: 'JavaScript' }, s: 'used', note: { tr: 'QuaTro Cyber Simulator, QuaTro CodLab, TablePay ve restoran siteleri', en: 'QuaTro Cyber Simulator, QuaTro CodLab, TablePay and the restaurant sites' } },
    { n: { tr: 'TypeScript', en: 'TypeScript' }, s: 'used', note: { tr: 'StudySystem ve M&H Hotel', en: 'StudySystem and M&H Hotel' } },
    { n: { tr: 'Node.js + Express', en: 'Node.js + Express' }, s: 'used', note: { tr: 'TablePay, CybSec ve M&H Hotel API', en: 'TablePay, CybSec and the M&H Hotel API' } },
    { n: { tr: 'React + Next.js', en: 'React + Next.js' }, s: 'used', note: { tr: 'M&H Hotel’in web sitesinde ve yönetim panelinde kullandım.', en: 'I used these on the M&H Hotel website and admin panel.' } },
    { n: { tr: 'HTML + CSS', en: 'HTML + CSS' }, s: 'used', note: { tr: 'QuaTro Studios sitesi, 16 restoran sitesi ve bu site', en: 'The QuaTro Studios site, 16 restaurant sites and this one' } },
    { n: { tr: 'Three.js (3B)', en: 'Three.js (3D)' }, s: 'used', note: { tr: 'CodLab\'ın 3B maskotu Quatro ve 3B avatarlar', en: 'CodLab\'s 3D mascot Quatro and 3D avatars' } },
    { n: { tr: 'Blender', en: 'Blender' }, s: 'used', note: { tr: 'QuaTro Cyber Simulator\'ın 3B karakterleri', en: '3D characters of QuaTro Cyber Simulator' } },
    { n: { tr: 'Zod doğrulama', en: 'Zod validation' }, s: 'used', note: { tr: 'StudySystem ve M&H Hotel API’lerinde gelen veriyi doğrulamak için kullandım.', en: 'I used Zod to validate inputs in the StudySystem and M&H Hotel APIs.' } },
    { n: { tr: 'C', en: 'C' }, s: 'used', note: { tr: 'Algoritma ve Programlamaya Giriş ve Bilgisayar Programlama dersleri', en: 'Introduction to Algorithms and Programming, and Computer Programming courses' } },
    { n: { tr: 'Yapay zekâ temelleri', en: 'AI basics' }, s: 'learning', note: { tr: 'Yapay Zekâ I ve II dersleri', en: 'Artificial Intelligence I and II courses' } }
  ] },
  { cat: 'ops', icon: 'stack', items: [
    { n: { tr: 'SQL', en: 'SQL' }, s: 'used', note: { tr: 'SQL’i Veri Tabanı Yönetim Sistemleri dersinde kullandım. CodLab’in Oracle ve SQL Server laboratuvarlarını yazdım.', en: 'I used SQL in my Database Management Systems course and wrote CodLab’s Oracle and SQL Server labs.' } },
    { n: { tr: 'Supabase', en: 'Supabase' }, s: 'used', note: { tr: 'CodLab’de Google ile giriş, haftalık lig ve bildirimler için kullandım.', en: 'I used Supabase for Google sign-in, weekly leagues and notifications in CodLab.' } },
    { n: { tr: 'PostgreSQL + Prisma', en: 'PostgreSQL + Prisma' }, s: 'used', note: { tr: 'M&H Hotel ve StudySystem', en: 'M&H Hotel and StudySystem' } },
    { n: { tr: 'Redis', en: 'Redis' }, s: 'used', note: { tr: 'M&H Hotel API', en: 'M&H Hotel API' } },
    { n: { tr: 'SQLite', en: 'SQLite' }, s: 'used', note: { tr: 'CybSec', en: 'CybSec' } },
    { n: { tr: 'Firebase', en: 'Firebase' }, s: 'used', note: { tr: 'TablePay’de sipariş ve ödeme verilerini saklamak için kullandım.', en: 'I used Firebase for order and payment data in TablePay.' } },
    { n: { tr: 'Docker Compose', en: 'Docker Compose' }, s: 'used', note: { tr: 'M&H Hotel’de PostgreSQL ve Redis’i Docker Compose ile çalıştırdım.', en: 'I used Docker Compose to run PostgreSQL and Redis for M&H Hotel.' } },
    { n: { tr: 'Git + GitHub', en: 'Git + GitHub' }, s: 'used', note: { tr: 'Tüm projelerim; QuaTro, CodLab ve bu site GitHub Pages\'te', en: 'All my projects; QuaTro, CodLab and this site run on GitHub Pages' } },
    { n: { tr: 'PWA ve Android (TWA)', en: 'PWA and Android (TWA)' }, s: 'used', note: { tr: 'QuaTro ve CodLab: çevrimdışı çalışma, Google Play paketi', en: 'QuaTro and CodLab: offline support, Google Play package' } },
    { n: { tr: 'iyzico entegrasyonu', en: 'iyzico integration' }, s: 'used', note: { tr: 'TablePay’in ödeme akışında ve 3D Secure adımında kullandım.', en: 'I used iyzico for TablePay’s checkout and 3D Secure flow.' } },
    { n: { tr: 'Cloudflare Tunnel', en: 'Cloudflare Tunnel' }, s: 'used', note: { tr: 'Restoranlar için hazırladığım demo sitelerine hızlı bağlantı vermek için kullandım.', en: 'I used Cloudflare Tunnel to share quick links to the restaurant demos.' } },
    { n: { tr: 'Windows paketleme', en: 'Windows packaging' }, s: 'used', note: { tr: 'Güvenlik uygulamalarının .exe derlemeleri ve PowerShell kurulumları', en: '.exe builds and PowerShell installers for the security apps' } }
  ] },
  { cat: 'soft', icon: 'soft', items: [
    { n: { tr: 'Ekip çalışması', en: 'Teamwork' }, s: 'personal', note: { tr: 'Ortak hedefi netleştirmek, görevleri paylaşmak ve ekip içinde iletişimi sürdürmek.', en: 'Clarifying the shared goal, dividing work and staying in touch with teammates.' } },
    { n: { tr: 'Problem çözme', en: 'Problem solving' }, s: 'personal', note: { tr: 'Sorunu adımlara ayırmak, nedenini anlamak ve uygun çözümü denemek.', en: 'Breaking a problem into steps, looking for the cause and trying a suitable solution.' } },
    { n: { tr: 'Disiplin', en: 'Discipline' }, s: 'personal', note: { tr: 'Öncelikleri belirlemek, düzenli çalışmak ve başladığım işi takip etmek.', en: 'Setting priorities, working consistently and following through.' } },
    { n: { tr: 'Hızlı öğrenme', en: 'Learning quickly' }, s: 'personal', note: { tr: 'Yeni bir konunun temelini anlayıp küçük bir örnekle pekiştirmek.', en: 'Learning the basics of a new topic and reinforcing them with a small example.' } }
  ] }
];
if (typeof module !== 'undefined') module.exports = SKILLS;
