#!/usr/bin/env python3
"""CV üretici: cv/index.html (TR), cv/en.html (EN) ve iki PDF.
Kaynak: Geylani'nin kendi CV PDF'i (14 Aralık 2026), LinkedIn ve site içeriği.
Telefon ve askerlik bilgisi bilerek sitede yok.
Kullanım: python3 tools/cv.py   (PDF için: pip install weasyprint)"""
import html, os, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
E = html.escape
EMAIL = 'geylani.karagenc34@gmail.com'
SCHOOL = 'geylanikaragenc@stu.aydin.edu.tr'
LINKS = [('geylanikaragenc.com', 'https://geylanikaragenc.com/'),
         ('linkedin.com/in/geylanikaragenc', 'https://www.linkedin.com/in/geylanikaragenc/'),
         ('github.com/geylanikaragenc', 'https://github.com/geylanikaragenc')]

D = {
 'tr': {
  'file': 'index.html', 'pdf': 'Geylani-Karagenc-CV.pdf', 'other': ('English', 'en.html'),
  'title': 'Siber Güvenlik Öğrencisi · Yazılım Geliştirici', 'loc': 'İstanbul',
  'h': {'profile': 'Profil', 'exp': 'Deneyim', 'edu': 'Eğitim', 'proj': 'Projeler', 'skills': 'Yetenekler', 'certs': 'Sertifikalar', 'langs': 'Diller'},
  'dl': 'PDF indir', 'school': 'Okul e-postası', 'back': 'Siteye dön',
  'profile': "Siber Güvenlik önlisans 2. sınıf öğrencisi (GNO 3,70/4) ve QuaTro Studios kurucu ortağı. Canlı yayındaki kod öğretme uygulaması QuaTro Codlab'da hata ayıklama ve veritabanı deneyimi edindim. Staj, yarı zamanlı ve giriş seviyesi IT / siber güvenlik fırsatları arıyorum.",
  'exp': [('Kurucu Ortak ve Geliştirici', 'QuaTro Studios', 'Kasım 2026 – devam ediyor', [
     "QuaTro Codlab'ı web'de yayına aldık ve Google Play dahili test aşamasına getirdik.",
     'Supabase (PostgreSQL) üzerinde hesaplar, haftalık lig ve bildir/engelle özelliklerini kurduk; SQL migration\'ları ve yetkilendirmeyle çalıştım.',
     'Profillerin kaydedilmemesine yol açan veritabanı kısıtı hatasını buldum; geçici çözümle kullanıcıları korudum, düzeltmeyi yerel PostgreSQL 16\'da test edip canlıya aldım.',
     'Android paketini GitHub Actions ile ürettik; KVKK metni ve hesap silme akışını hazırladık.'])],
  'edu': [('İstanbul Aydın Üniversitesi', 'Önlisans, Siber Güvenlik', 'Eylül 2025 – Haziran 2027 (beklenen)', [
     'GNO 3,70/4 · İlgili dersler: Siber Saldırı Türleri ve Savunma Yöntemleri, Kriptografi Temelleri, Güvenlik Duvarları ve IDS/IPS, Veri Tabanı ve Yazılım Güvenliği, Güvenlik Politikaları ve Yasal Mevzuat',
     'Araştırma ödevleri: log analizi ile saldırı tespiti, steganografi, honeypot']),
   ('İstanbul Üniversitesi (AUZEF)', 'Önlisans, Bilgisayar Programcılığı', 'Eylül 2026 – Haziran 2028 (1. sınıf)', [
     'Dersler: Açık Kaynak İşletim Sistemleri, Algoritma ve Programlamaya Giriş, Veri Tabanı Tasarımı, Programcılar İçin Matematik'])],
  'proj': [('QuaTro Codlab', "SQL, Python, JavaScript, C#, HTML ve CSS'i 5 seviyede öğreten uygulama; Oracle ve SQL Server tarzı 60 senaryolu lab. PWA olarak geliştirildi, TWA ile Android'e paketlendi. geylanikaragenc.com/codlab"),
           ('QuaTro Cyber Simulator', "Tarayıcıda çalışan strateji oyunu: görevler, ağ haritası ve konsol; sahte kargo/banka SMS'leriyle smishing farkındalığı. geylanikaragenc.com/quatro-web"),
           ('Kişisel portföy sitesi', 'geylanikaragenc.com: projeler, dersler ve yetenekler.')],
  'skills': [('Siber güvenlik', 'Ağ güvenliği, Linux, Wireshark, Nmap, log analizi, IDS/IPS temelleri'),
             ('Programlama', 'Python, C, JavaScript, HTML, CSS'),
             ('Veritabanı', 'SQL, PostgreSQL (Supabase), Oracle ve SQL Server söz dizimi'),
             ('Araçlar', 'Git, GitHub Actions, GitHub Pages, PWA/TWA · KVKK ve Play veri güvenliği beyanı')],
  'certs': [('Ağ Temelleri', 'BTK Akademi · Ekim 2025', 'BozfxD1j78'), ('Siber Güvenliğe Giriş', 'BTK Akademi · Ekim 2025', 'D2xhEJ4ov4')], 'verify': 'Doğrula',
  'langs': [('Türkçe', 'ana dil'), ('İngilizce', 'B2'), ('Lehçe', 'başlangıç')],
 },
 'en': {
  'file': 'en.html', 'pdf': 'Geylani-Karagenc-CV-EN.pdf', 'other': ('Türkçe', './'),
  'title': 'Cybersecurity Student · Software Developer', 'loc': 'Istanbul',
  'h': {'profile': 'Profile', 'exp': 'Experience', 'edu': 'Education', 'proj': 'Projects', 'skills': 'Skills', 'certs': 'Certificates', 'langs': 'Languages'},
  'dl': 'Download PDF', 'school': 'School email', 'back': 'Back to the site',
  'profile': "Second-year cybersecurity associate degree student (GPA 3.70/4) and co-founder of QuaTro Studios. I gained debugging and database experience on QuaTro Codlab, a live app that teaches coding. Looking for internships, part-time and entry-level IT / cybersecurity roles.",
  'exp': [('Co-founder and Developer', 'QuaTro Studios', 'November 2026 – present', [
     'Launched QuaTro Codlab on the web and brought it to internal testing on Google Play.',
     'Built accounts, weekly leagues and report/block features on Supabase (PostgreSQL); worked with SQL migrations and authorization.',
     'Found a database constraint bug that stopped profiles from saving; protected users with a temporary fix, tested the real fix on a local PostgreSQL 16 and shipped it.',
     'Built the Android package with GitHub Actions; prepared the privacy notice (KVKK) and the account deletion flow.'])],
  'edu': [('Istanbul Aydın University', 'Associate degree, Cybersecurity', 'September 2025 – June 2027 (expected)', [
     'GPA 3.70/4 · Relevant courses: Cyber Attack Types and Defence Methods, Fundamentals of Cryptography, Firewalls and IDS/IPS, Database and Software Security, Security Policies and Legislation',
     'Research assignments: attack detection through log analysis, steganography, honeypots']),
   ('Istanbul University (AUZEF)', 'Associate degree, Computer Programming', 'September 2026 – June 2028 (1st year)', [
     'Courses: Open Source Operating Systems, Introduction to Algorithms and Programming, Database Design, Mathematics for Programmers'])],
  'proj': [('QuaTro Codlab', 'An app that teaches SQL, Python, JavaScript, C#, HTML and CSS across 5 levels, with 60 scenario labs in the style of Oracle and SQL Server. Built as a PWA and packaged for Android with TWA. geylanikaragenc.com/codlab'),
           ('QuaTro Cyber Simulator', 'A browser strategy game with missions, a network map and a console; builds smishing awareness with fake parcel and bank texts. geylanikaragenc.com/quatro-web'),
           ('Personal portfolio site', 'geylanikaragenc.com: projects, courses and skills.')],
  'skills': [('Cybersecurity', 'Network security, Linux, Wireshark, Nmap, log analysis, IDS/IPS basics'),
             ('Programming', 'Python, C, JavaScript, HTML, CSS'),
             ('Databases', 'SQL, PostgreSQL (Supabase), Oracle and SQL Server syntax'),
             ('Tools', 'Git, GitHub Actions, GitHub Pages, PWA/TWA · KVKK and Play data safety declarations')],
  'certs': [('Network Fundamentals', 'BTK Academy · October 2025', 'BozfxD1j78'), ('Introduction to Cybersecurity', 'BTK Academy · October 2025', 'D2xhEJ4ov4')], 'verify': 'Verify',
  'langs': [('Turkish', 'native'), ('English', 'B2'), ('Polish', 'beginner')],
 }}

CSP = "default-src 'none'; style-src 'self'; font-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"

def page(l, for_pdf=False):
    d = D[l]
    def sec(k, body): return '<section class="cv-sec"><h2>' + E(d['h'][k]) + '</h2>' + body + '</section>'
    def item(t, sub, date, bullets):
        return ('<div class="cv-item"><div class="cv-row"><h3>' + E(t) + '</h3><span class="cv-date">' + E(date) + '</span></div>'
                '<p class="cv-sub">' + E(sub) + '</p><ul>' + ''.join('<li>' + E(b) + '</li>' for b in bullets) + '</ul></div>')
    contact = ['<a href="mailto:' + EMAIL + '">' + EMAIL + '</a>', E(d['school']) + ': <a href="mailto:' + SCHOOL + '">' + SCHOOL + '</a>'] + ['<a href="' + u + '">' + E(t) + '</a>' for t, u in LINKS]
    bar = '' if for_pdf else ('<nav class="cv-bar" aria-label="CV"><a href="../">← ' + E(d['back']) + '</a><span>'
           '<a href="' + d['other'][1] + '" hreflang="' + ('en' if l == 'tr' else 'tr') + '">' + E(d['other'][0]) + '</a>'
           '<a class="cv-dl" href="' + d['pdf'] + '" download>' + E(d['dl']) + '</a></span></nav>')
    body = (
      '<header class="cv-head"><h1>Geylani Karagenç</h1><p class="cv-title">' + E(d['title']) + '</p>'
      '<p class="cv-contact"><span>' + E(d['loc']) + '</span>' + ''.join('<span>' + c + '</span>' for c in contact) + '</p></header>'
      + sec('profile', '<p>' + E(d['profile']) + '</p>')
      + sec('exp', ''.join(item(*x) for x in d['exp']))
      + sec('edu', ''.join(item(a, b, c, e) for a, b, c, e in d['edu']))
      + sec('proj', '<dl class="cv-dl2">' + ''.join('<dt>' + E(a) + '</dt><dd>' + E(b) + '</dd>' for a, b in d['proj']) + '</dl>')
      + sec('skills', '<dl class="cv-dl2">' + ''.join('<dt>' + E(a) + '</dt><dd>' + E(b) + '</dd>' for a, b in d['skills']) + '</dl>')
      + '<div class="cv-two">'
      + sec('certs', '<ul class="cv-plain">' + ''.join('<li><b>' + E(a) + '</b> <span>' + E(b) + ' · <a href="https://www.btkakademi.gov.tr/portal/certificate/validate?certificateId=' + c + '">' + E(d['verify']) + ' (' + c + ')</a></span></li>' for a, b, c in d['certs']) + '</ul>')
      + sec('langs', '<ul class="cv-plain">' + ''.join('<li><b>' + E(a) + '</b> <span>' + E(b) + '</span></li>' for a, b in d['langs']) + '</ul>')
      + '</div>')
    return ('<!doctype html>\n<html lang="' + l + '">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
            + ('' if for_pdf else '<meta http-equiv="Content-Security-Policy" content="' + CSP + '">\n')
            + '<title>Geylani Karagenç · CV</title>\n'
            '<meta name="description" content="' + E(d['title']) + ', ' + E(d['loc']) + '">\n'
            '<link rel="canonical" href="https://geylanikaragenc.com/cv/' + ('' if l == 'tr' else 'en.html') + '">\n'
            '<link rel="alternate" hreflang="tr" href="https://geylanikaragenc.com/cv/">\n'
            '<link rel="alternate" hreflang="en" href="https://geylanikaragenc.com/cv/en.html">\n'
            '<link rel="stylesheet" href="../css/fonts.css">\n<link rel="stylesheet" href="../css/cv.css?v=1">\n'
            '</head>\n<body' + (' class="pdf"' if for_pdf else '') + '>\n' + bar + '<main class="cv">' + body + '</main>\n</body>\n</html>\n')

def pdf_fonts():
    from fontTools.ttLib import TTFont
    tmp = tempfile.mkdtemp(prefix='cvfont')
    css, fams = [], {}
    for fn in sorted(os.listdir(os.path.join(ROOT, 'fonts'))):
        if not fn.endswith('.woff2'): continue
        base = fn[:-6]
        fam = {'chakra': 'Chakra Petch', 'ibm-plex-mono': 'IBM Plex Mono', 'ibm-plex-sans': 'IBM Plex Sans'}[next(k for k in ('chakra', 'ibm-plex-mono', 'ibm-plex-sans') if base.startswith(k))]
        w = base.split('-')[-2]; ext = '-ext-' in base
        f = TTFont(os.path.join(ROOT, 'fonts', fn)); f.flavor = None
        out = os.path.join(tmp, base + '.ttf'); f.save(out)
        name = fam + (' X' if ext else ' L')
        css.append("@font-face{font-family:'%s';font-weight:%s;src:url('file://%s')}" % (name, w, out))
        fams[fam] = "'%s L','%s X'" % (fam, fam)
    css.append("body{font-family:%s}h1{font-family:%s}h2{font-family:%s}" % (fams['IBM Plex Sans'], fams['Chakra Petch'], fams['IBM Plex Mono']))
    return '<style>' + ''.join(css) + '</style>'

def main():
    out = os.path.join(ROOT, 'cv')
    os.makedirs(out, exist_ok=True)
    for l in D:
        open(os.path.join(out, D[l]['file']), 'w', encoding='utf-8').write(page(l))
    try:
        from weasyprint import HTML
    except ImportError:
        print('weasyprint yok, PDF atlandı'); return
    fonts = pdf_fonts()
    for l in D:
        HTML(string=page(l, True).replace('</head>', fonts + '</head>').replace('<link rel="stylesheet" href="../css/fonts.css">\n', ''), base_url=os.path.join(out, 'x.html')).write_pdf(
            os.path.join(out, D[l]['pdf']), pdf_variant=None)
        print('yazıldı', D[l]['pdf'])

if __name__ == '__main__':
    main()
