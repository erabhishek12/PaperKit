# Secondary pages: guides, FAQ, about, privacy, terms, contact, 404.
from layout import (SITE, VER, TODAY, DEV_EMAIL, icon, esc, layout, subhero, close_cta,
                    faq_html, crumbs_html, crumbs_ld, faq_ld, howto_ld, article_ld)

# ---------------------------------------------------------------- GUIDES INDEX
GUIDES = [
    ('guides/merge-pdf-on-android.html', 'How to merge PDFs on Android without uploading', 'Combine marksheets, scans and receipts into one clean PDF, offline, in the right order, in under a minute.', 'merge'),
    ('guides/compress-pdf-on-android.html', 'How to compress a PDF on Android to any size', 'Shrink big PDFs for exam forms, job portals and WhatsApp, with quality you can actually read.', 'compress'),
    ('guides/images-to-pdf-android.html', 'How to convert images to PDF on Android', 'Turn phone photos of documents into a single, ordered, shareable PDF, no cloud involved.', 'images-to-pdf'),
]

def guides_index():
    cards = ''
    for i, (href, title, desc, ic) in enumerate(GUIDES):
        cards += f'''<a class="guidecard" href="{href}" data-reveal data-delay="{i}">
      <div class="guidecard__top"><img src="assets/icons/{ic}.png" alt="" width="64" height="64" loading="lazy"></div>
      <div class="guidecard__body"><h2 class="h3like">{esc(title)}</h2><p>{esc(desc)}</p><span class="more">Read guide {icon('arrow', 14)}</span></div></a>'''
    body = subhero('Guides for everyday document work',
                   'Short, practical walkthroughs of the workflows people use PaperKit for most. Every method works offline.',
                   crumbs_html([('Home', 'index.html'), ('Guides', 'guides.html')])) + f'''
<section class="section"><div class="wrap"><div class="guidecards">{cards}</div></div></section>
<section class="section section--tint"><div class="wrap"><div class="callout" data-reveal><b>New to PaperKit?</b> Start with the <a href="setup.html">installation and setup guides</a>, then read <a href="how-to-use.html">how to use</a> the tools on phone and PC.</div></div></section>
{close_cta()}
'''
    itemlist = {'@context': 'https://schema.org', '@type': 'ItemList',
                'itemListElement': [{'@type': 'ListItem', 'position': i + 1, 'url': SITE + '/' + g[0], 'name': g[1]} for i, g in enumerate(GUIDES)]}
    return layout(path='guides.html', title='PaperKit guides, merge, compress and convert PDFs on Android',
                  desc='Step-by-step Android guides: merge PDFs offline, compress PDFs for form portals, and convert images to PDF. All methods keep your files on your phone.',
                  keywords='merge PDF Android guide, compress PDF tutorial, image to PDF Android, offline PDF how to, PaperKit guides',
                  body=body, ld=[crumbs_ld([('Home', ''), ('Guides', 'guides.html')]), itemlist], active='guides.html')

# ---------------------------------------------------------------- GUIDE PAGES
def guide_merge():
    steps = [
        ('Open Merge PDF', 'Launch PaperKit, stay on the PDF tab and tap Merge PDF. You can also share several PDFs into PaperKit from your file manager or WhatsApp, they land here automatically.'),
        ('Add your files', 'Tap the drop area and pick two or more PDFs. Scanned marksheets, receipts and downloaded forms all work.'),
        ('Set the order', 'Drag the files into the exact order you want the pages to appear. The first file becomes the start of the merged document.'),
        ('Merge and save', 'Tap Merge. PaperKit combines the files on your phone in seconds and saves the result, nothing is uploaded.'),
    ]
    faq = [
        ('Can I merge password-protected PDFs?', 'Get them first with the Get PDF tool (you need the password), then merge. This keeps the protection decision in your hands.'),
        ('Is there a page or file limit?', 'There is no artificial limit. Very large merges depend on your phone\'s memory; merging a few hundred pages is comfortable on most devices.'),
        ('Will the merged PDF keep bookmarks and quality?', 'Page content and quality are preserved exactly, merging does not re-compress your pages.'),
    ]
    body = subhero('How to merge PDFs on Android without uploading',
                   'Combine marksheets, scans and receipts into one clean PDF, offline, in the right order, in under a minute.',
                   crumbs_html([('Home', '../index.html'), ('Guides', '../guides.html'), ('Merge PDFs', 'merge-pdf-on-android.html')])) + f'''
<section class="section"><div class="wrap"><div class="article">
<p><strong>Merging PDFs sounds simple until you try it on a phone.</strong> Most websites ask you to upload every file, wait in a queue, and then download the result, which is slow on mobile data and a genuine privacy risk when the files are marksheets, ID documents or bank statements. This guide shows the offline method with PaperKit, where the merge happens entirely on your device.</p>
<div class="callout"><b>Before you start:</b> install <a href="../download.html">PaperKit</a> (free, v{VER}). No account is needed to browse; sign in once to run tools.</div>
<h2>Step by step: merge PDFs offline</h2>
{''.join(f'<h2 class="h3like">Step {i+1}: {esc(t)}</h2><p>{esc(d)}</p>' for i, (t, d) in enumerate(steps))}
<h2>Getting the order right</h2>
<p>Application portals usually want documents in a specific sequence, for example photo page first, then marksheets, then certificates. PaperKit's merge screen lists your files as cards you can drag. A good habit: rename or pick files in order, then double-check the list before tapping Merge. If the result looks wrong, just reorder and merge again; the original files are never modified.</p>
<h2>Tips for clean merges</h2>
<ul>
<li><strong>Scan square:</strong> if you're merging phone photos, convert them with <a href="images-to-pdf-android.html">Images to PDF</a> first so every page has the same size.</li>
<li><strong>Compress after merging:</strong> portals often cap uploads at 1 to 2 MB. Run the merged file through <a href="compress-pdf-on-android.html">Compress PDF</a> to hit the target.</li>
<li><strong>Rotate stragglers:</strong> a sideways scanned page can be fixed with Rotate PDF before merging, so the final document reads cleanly.</li>
<li><strong>Keep originals:</strong> PaperKit always writes a new file; your source PDFs stay untouched.</li>
</ul>
<h2>Why not just use an online merger?</h2>
<p>Online mergers are convenient on a desktop, but they require handing your documents to a third-party server, and most delete files “after a few hours”, a promise you cannot verify. For anything sensitive, an on-device merge is strictly safer: there is no copy of your file anywhere except your phone. It also works in airplane mode, which makes it faster on weak connections.</p>
<h2>Frequently asked questions</h2>
{faq_html(faq)}
<p style="margin-top:26px"><a class="btn btn--sky" href="../download.html">{icon('download', 16)} Get PaperKit free</a></p>
</div></div></section>
'''
    return layout(path='guides/merge-pdf-on-android.html', title='How to merge PDFs on Android without uploading (2026 guide)',
                  desc='Merge PDF files on your Android phone offline with PaperKit. Step-by-step guide, ordering tips, and how to keep sensitive documents private. Free, no uploads.',
                  keywords='merge PDF Android, combine PDF offline, merge PDF without uploading, join PDF files phone, PaperKit merge',
                  body=body, og_type='article',
                  ld=[crumbs_ld([('Home', ''), ('Guides', 'guides.html'), ('Merge PDFs', 'guides/merge-pdf-on-android.html')]),
                      article_ld('How to merge PDFs on Android without uploading', 'Offline step-by-step PDF merging guide.', 'guides/merge-pdf-on-android.html'),
                      howto_ld('Merge PDFs on Android', 'Combine PDF files offline in four steps.', steps), faq_ld(faq)],
                  active='guides.html')

def guide_compress():
    steps = [
        ('Open Compress PDF', 'In PaperKit\'s PDF tab, tap Compress PDF. You can also share a PDF into PaperKit and choose the compress tool.'),
        ('Pick the file and a target', 'Select your PDF, then choose a quality preset or a target size, for example “under 1 MB” for a form portal.'),
        ('Compress on-device', 'Tap Compress. PaperKit re-encodes images and streams locally; text stays sharp because it is not rasterized.'),
        ('Check and save', 'Compare the before/after sizes shown in the result, preview a page, and save. If the portal wants it smaller, run it again with a stronger preset.'),
    ]
    faq = [
        ('Will compression make my PDF blurry?', 'Text stays vector-sharp. Only embedded images are re-encoded, and you control the quality preset, choose a lighter preset if scans must stay crisp.'),
        ('Can I hit an exact size like 500 KB?', 'Use the target-size option and PaperKit will aim for it. If a file is mostly high-resolution photos, a second pass with a stronger preset gets you closer.'),
        ('Does compressing remove passwords or signatures?', 'Compression preserves page content. Digital signatures may need re-validation after any rewrite, for signed legal documents keep the original.'),
    ]
    body = subhero('How to compress a PDF on Android to any size',
                   'Shrink big PDFs for exam forms, job portals and WhatsApp, with quality you can actually read.',
                   crumbs_html([('Home', '../index.html'), ('Guides', '../guides.html'), ('Compress PDF', 'compress-pdf-on-android.html')])) + f'''
<section class="section"><div class="wrap"><div class="article">
<p><strong>“Upload a PDF under 1 MB.”</strong> Every student and job applicant knows that line. Phone scans routinely come out at 8 to 15 MB, and most online compressors want you to upload the very document you're trying to submit. Here's the offline workflow with PaperKit, including how to choose a preset that keeps your document readable.</p>
<div class="callout"><b>Rule of thumb:</b> text-heavy PDFs compress enormously; photo-heavy scans compress less. Start with the medium preset and only go stronger if the portal demands it.</div>
<h2>Step by step: compress without uploading</h2>
{''.join(f'<h2 class="h3like">Step {i+1}: {esc(t)}</h2><p>{esc(d)}</p>' for i, (t, d) in enumerate(steps))}
<h2>Choosing the right preset</h2>
<ul>
<li><strong>Light:</strong> best for documents you'll print. Keeps images near-original quality.</li>
<li><strong>Balanced:</strong> the everyday choice for applications and email attachments, typically 60 to 85% smaller.</li>
<li><strong>Strong:</strong> for strict portal caps (200 to 500 KB). Scans get visibly softer, so zoom in and check readability before submitting.</li>
</ul>
<h2>Why are my scans so big in the first place?</h2>
<p>Scanner apps embed a full-resolution photo of each page. A 12-megapixel photo is several megabytes even when the page is just black text. Two habits help: scan in “document” mode (not photo mode), and run <a href="merge-pdf-on-android.html">merges</a> before a single compression pass so you only compress once.</p>
<h2>Compressing for WhatsApp and email</h2>
<p>WhatsApp documents cap around 100 MB and email around 25 MB, but recipients on mobile data will thank you for files under 5 MB. The balanced preset is almost always enough. If you're sending photos rather than a document, the Image Compress tool in the <a href="../tools.html">image lab</a> is the better fit.</p>
<h2>Frequently asked questions</h2>
{faq_html(faq)}
<p style="margin-top:26px"><a class="btn btn--sky" href="../download.html">{icon('download', 16)} Get PaperKit free</a></p>
</div></div></section>
'''
    return layout(path='guides/compress-pdf-on-android.html', title='How to compress PDF on Android, hit 1 MB or 500 KB targets offline',
                  desc='Compress PDF files on Android without uploading. Presets explained, exact-size targets for exam and job portals, and quality tips. Free with PaperKit.',
                  keywords='compress PDF Android, reduce PDF size 1MB, PDF compressor offline, shrink PDF for form upload, PaperKit compress',
                  body=body, og_type='article',
                  ld=[crumbs_ld([('Home', ''), ('Guides', 'guides.html'), ('Compress PDF', 'guides/compress-pdf-on-android.html')]),
                      article_ld('How to compress PDF on Android', 'Offline PDF compression with size targets.', 'guides/compress-pdf-on-android.html'),
                      howto_ld('Compress a PDF on Android', 'Reduce PDF size offline in four steps.', steps), faq_ld(faq)],
                  active='guides.html')

def guide_images():
    steps = [
        ('Open Images to PDF', 'In PaperKit, switch to the Image tab and tap Images to PDF, or select several photos in your gallery and share them into PaperKit.'),
        ('Pick your photos', 'Select the document photos in any order; you can rearrange them afterwards. Portrait and landscape shots can be mixed.'),
        ('Arrange and fit', 'Drag pages into order and choose the page fit: auto page size, A4, or fit-to-image with margins.'),
        ('Create the PDF', 'Tap Create. PaperKit builds the PDF locally and saves it, ready to merge, compress, sign or share.'),
    ]
    faq = [
        ('Can I make a searchable PDF from photos?', 'Yes, after creating the PDF, run the OCR tool to extract text, or use the searchable-PDF workflow so the text layer is embedded.'),
        ('What photo quality do I need?', 'Any modern phone camera is fine. Shoot in good light, keep the page flat, and avoid shadows across the text, compression and OCR both work better.'),
        ('Does it work with screenshots?', 'Absolutely. Screenshots are just images; they convert the same way and are great for combining chat receipts or web pages into one PDF.'),
    ]
    body = subhero('How to convert images to PDF on Android',
                   'Turn phone photos of documents into a single, ordered, shareable PDF, no cloud involved.',
                   crumbs_html([('Home', '../index.html'), ('Guides', '../guides.html'), ('Images to PDF', 'images-to-pdf-android.html')])) + f'''
<section class="section"><div class="wrap"><div class="article">
<p><strong>Portals want one PDF; your phone has twelve photos.</strong> Marksheets, Aadhaar copies, rent agreements, whiteboard notes, the camera roll is where documents start, and a PDF is where they need to end up. This guide converts images to a clean PDF entirely on your phone, then shows the follow-up moves that make the file submission-ready.</p>
<h2>Step by step: photos to PDF</h2>
{''.join(f'<h2 class="h3like">Step {i+1}: {esc(t)}</h2><p>{esc(d)}</p>' for i, (t, d) in enumerate(steps))}
<h2>Choosing a page size</h2>
<ul>
<li><strong>A4:</strong> the safe default for anything you'll print or submit to an office.</li>
<li><strong>Auto or fit-to-image:</strong> keeps each photo's own proportions, great for receipts and screenshots.</li>
<li><strong>Margins:</strong> add a small margin if the document will be printed and bound.</li>
</ul>
<h2>Make it submission-ready</h2>
<p>A fresh image-PDF can be large because every page is a photo. The usual finishing sequence is: <a href="compress-pdf-on-android.html">compress</a> to the portal's size cap, <a href="merge-pdf-on-android.html">merge</a> with any other PDFs it must accompany, and add a signature with Sign PDF if required. All of these run offline in PaperKit, so the whole pipeline from camera roll to submission takes a couple of minutes.</p>
<h2>Better photos, better PDFs</h2>
<p>Place the document on a contrasting background, shoot straight-on rather than at an angle, and tap to focus on the text. If your scanner app offers edge detection, use it, cropped, deskewed pages look professional and compress far better. For ID-style photos, the dedicated ID Photo tool produces the exact dimensions portals expect.</p>
<h2>Frequently asked questions</h2>
{faq_html(faq)}
<p style="margin-top:26px"><a class="btn btn--sky" href="../download.html">{icon('download', 16)} Get PaperKit free</a></p>
</div></div></section>
'''
    return layout(path='guides/images-to-pdf-android.html', title='How to convert images to PDF on Android (offline, free)',
                  desc='Convert JPG and PNG photos to a single PDF on Android without cloud uploads. Page order, A4 fit, OCR and compression tips. Free with PaperKit.',
                  keywords='image to PDF Android, JPG to PDF offline, photo to PDF converter, pictures to PDF phone, PaperKit images to PDF',
                  body=body, og_type='article',
                  ld=[crumbs_ld([('Home', ''), ('Guides', 'guides.html'), ('Images to PDF', 'guides/images-to-pdf-android.html')]),
                      article_ld('How to convert images to PDF on Android', 'Offline photo-to-PDF conversion guide.', 'guides/images-to-pdf-android.html'),
                      howto_ld('Convert images to PDF on Android', 'Turn photos into one PDF offline.', steps), faq_ld(faq)],
                  active='guides.html')

# ---------------------------------------------------------------- FAQ
ALL_FAQ = [
    ('Is PaperKit free? Are there hidden charges?', 'PaperKit is completely free: all 99 tools, no ads, no watermarks on output, no premium tier. If you find it useful, you can optionally support the developer via the donation link in the app.'),
    ('Do my files ever leave my phone?', 'No. Every tool runs on-device. PaperKit has no file-upload server, so your documents, photos and scans are processed in local memory and saved back to your phone only.'),
    ('Does it work without internet?', 'Yes. After installation, all tools work offline. Internet is only used for optional features: signing in, checking for updates, and admin announcements.'),
    ('Why isn\'t it on the Google Play Store?', 'Direct APK distribution lets updates ship quickly while the app is young. The APK is release-signed and updates are SHA-256 verified. A Play Store listing is planned for a future release.'),
    ('Is installing an APK safe?', 'Yes, when it comes from the official source. Download only from this site, and note that in-app updates verify the SHA-256 checksum before the installer opens, rejecting tampered files. The Android setup page shows the exact warning screens and safe steps.'),
    ('My phone or PC says the app is dangerous or unverified. What should I do?', 'That warning is expected for a direct APK or an unsigned EXE. Verify you downloaded from this official site and compare the SHA-256. On Android, allow only this source and use Install anyway if Play Protect blocks it. On Windows, click More info then Run anyway. Do not disable antivirus or SmartScreen globally. The setup pages have screenshots.'),
    ('How do I use PaperKit after installing?', 'Pick a tool, add your files, choose options, run, then save or share. On phone you can tap the picker or share files into PaperKit. On PC you can click the picker, press Ctrl+O, or drag files onto the window. The How to use page walks through both with screenshots.'),
    ('Which Android versions are supported?', 'Android 6.0 (API 23) and above, up to Android 15 (target SDK 35). Both phones and tablets work; the layout adapts to large screens.'),
    ('Do I need an account?', 'You can browse every tool without an account. A free account is required to run tools, and it only stores your email and preferences, never your files.'),
    ('What permissions does the app ask for?', 'Files you explicitly pick or share into the app, plus optional notification permission for announcements. PaperKit does not request contacts, location, camera or microphone access.'),
    ('How do updates work?', 'The app checks an update config published by the developer. When a newer version exists you see release notes and size; the download is verified and handed to Android\'s installer. Your data is preserved across updates.'),
    ('I installed v1.13 or earlier, how do I update?', 'Versions up to v1.13 used a different (debug) signing key, so Android requires a one-time uninstall of the old app before installing v1.14+. From v1.14 onward, updates install smoothly over the top.'),
    ('Can I delete notifications I don\'t want?', 'Yes. Open the notification centre from the bell icon and tap the trash button on any item. Deletion is per-device and instant; it does not affect other users.'),
    ('The app asked for notification permission, will it keep asking?', 'No. PaperKit asks at most once. If you allow or deny, that decision is respected on every future launch. You can change it anytime in Settings or Android system settings.'),
    ('Can I customize how the app looks?', 'Extensively: light and dark theme, twelve accent colours plus custom, corner styles, grid, list, circle and compact tool layouts, taglines, hero, content size and navigation style.'),
    ('Is there a version for my computer?', 'Yes. PaperKit Desktop brings the same 99 tools to Windows 10 and 11 as a native app that runs fully offline, with drag and drop, native save dialogs and offline AI background removal. See the <a href="desktop.html">Windows page</a>.'),
    ('Who makes PaperKit?', 'Abhishek Kumar, a B.Tech Computer Science student from Bihar, India. PaperKit is one of 16+ shipped projects, see the <a href="about.html">about page</a> for links.'),
    ('How do I report a bug or request a tool?', 'Use the <a href="contact.html">contact page</a>, email or WhatsApp both reach the developer directly. Include your app version (Settings → About) and what you expected to happen.'),
]

def faq_page():
    body = subhero('Frequently asked questions',
                   'Everything about privacy, installation, updates and customization, answered straight.',
                   crumbs_html([('Home', 'index.html'), ('FAQ', 'faq.html')])) + f'''
<section class="section"><div class="wrap">{faq_html(ALL_FAQ)}</div></section>
{close_cta()}
'''
    return layout(path='faq.html', title='PaperKit FAQ, privacy, APK safety, updates and customization',
                  desc='Answers about PaperKit: is it free, do files get uploaded, APK safety, supported Android versions, offline use, updates, permissions and customization.',
                  keywords='PaperKit FAQ, is PaperKit safe, PaperKit privacy, APK install help, PaperKit update, offline PDF app questions',
                  body=body, ld=[crumbs_ld([('Home', ''), ('FAQ', 'faq.html')]), faq_ld([(q, a.replace('<a href="about.html">', '').replace('<a href="contact.html">', '').replace('</a>', '')) for q, a in ALL_FAQ])],
                  active='faq.html')

# ---------------------------------------------------------------- ABOUT
def about():
    body = subhero('Built by a student, for everyone',
                   'PaperKit is a privacy-first toolkit made in Bihar, India, fast, free and honest about your data.',
                   crumbs_html([('Home', 'index.html'), ('About', 'about.html')])) + f'''
<section class="section">
  <div class="wrap">
    <div class="dev">
      <div class="dev__img" data-reveal><img src="assets/chibi-dev.png" alt="PaperKit developer mascot" loading="lazy" width="320" height="320"></div>
      <div class="dev__text" data-reveal>
        <h2>Abhishek Kumar</h2>
        <p class="dev__role">Web Developer, B.Tech CSE, Bihar, India</p>
        <p class="dev__bio">A second-year computer science student building fast, privacy-first tools for students and small businesses. PaperKit is one of sixteen shipped projects, made with care, free for everyone.</p>
        <div class="dev__links">
          <a class="devlink" href="https://erabhi.in" rel="noopener">{icon('globe', 17)} Portfolio</a>
          <a class="devlink" href="https://github.com/erabhishek12" rel="noopener">{icon('github', 17)} GitHub</a>
          <a class="devlink" href="https://www.instagram.com/naturelensbyabhi" rel="noopener">{icon('instagram', 17)} Instagram</a>
          <a class="devlink" href="https://wa.me/919546983729" rel="noopener">{icon('chat', 17)} WhatsApp</a>
          <a class="devlink" href="mailto:{DEV_EMAIL}">{icon('mail', 17)} Email</a>
          <a class="devlink" href="https://buymeacoffee.com/im_er_abhishek" rel="noopener">{icon('coffee', 17)} Buy me a coffee</a>
        </div>
      </div>
    </div>
  </div>
</section>
<section class="section section--tint"><div class="wrap"><div class="prose">
<h2 data-reveal>Why PaperKit exists</h2>
<p data-reveal>Every student in India has lived this: a portal asks for “one PDF under 1 MB”, your documents are photos on your phone, and every website that offers to help wants you to upload your marksheet, Aadhaar or bank statement to a server you know nothing about. PaperKit was built to end that trade-off. The tools come to your file, the file never goes to the tools.</p>
<h2 data-reveal>The principles</h2>
<ul data-reveal>
<li><strong>Privacy is architecture, not a policy.</strong> There is no file server, so there is nothing to leak, sell or subpoena.</li>
<li><strong>Free means free.</strong> No ads, no watermarks, no “pro” gate on the tool you urgently need.</li>
<li><strong>Fast on real phones.</strong> The app is tuned for mid-range Android devices and weak connections, not just flagships on Wi-Fi.</li>
<li><strong>Honest updates.</strong> Every release is signed, checksum-verified and documented in the changelog.</li>
</ul>
<h2 data-reveal>By the numbers</h2>
<ul data-reveal>
<li>99 tools across PDF, image and daily toolkits, each one audited before release</li>
<li>0 files uploaded, by design</li>
<li>16+ projects shipped by the developer</li>
<li>2 platforms: a lightweight APK for Android 6.0+ and a fully offline app for Windows 10/11</li>
</ul>
</div></div></section>
{close_cta()}
'''
    person = {'@context': 'https://schema.org', '@type': 'Person', 'name': 'Abhishek Kumar', 'url': 'https://erabhi.in',
              'jobTitle': 'Web Developer', 'address': {'@type': 'PostalAddress', 'addressRegion': 'Bihar', 'addressCountry': 'IN'},
              'sameAs': ['https://github.com/erabhishek12', 'https://www.instagram.com/naturelensbyabhi']}
    return layout(path='about.html', title='About PaperKit and its developer, Abhishek Kumar',
                  desc='PaperKit is built by Abhishek Kumar, a B.Tech CSE student from Bihar, India. Learn why the app exists, its privacy-first principles and the developer behind it.',
                  keywords='PaperKit developer, Abhishek Kumar erabhi, PaperKit about, privacy first app India, student developer Bihar',
                  body=body, ld=[crumbs_ld([('Home', ''), ('About', 'about.html')]), person], active='about.html')

# ---------------------------------------------------------------- PRIVACY
def privacy():
    body = subhero('Privacy policy',
                   f'Last updated {TODAY}. The short version: your files stay on your device, always.',
                   crumbs_html([('Home', 'index.html'), ('Privacy', 'privacy.html')])) + f'''
<section class="section section--dark">
  <div class="wrap">
    <div class="section__head" data-reveal>
      <h2>Your files never leave your device</h2>
      <p>Every operation runs locally, on your phone or your computer. There is no upload button, because there is no server to upload to.</p>
    </div>
    <div class="privacy__grid" data-reveal>
      <div class="pcard"><div class="big">0</div><b>Files uploaded</b><p>Documents and photos are processed in the app and stay on your device.</p></div>
      <div class="pcard pcard--blue"><div class="big">100%</div><b>On-device</b><p>PDF, image and OCR engines run locally using open-source libraries.</p></div>
      <div class="pcard pcard--green"><div class="big">Offline</div><b>No internet needed</b><p>Once installed, the tools run with no connection at all.</p></div>
    </div>
  </div>
</section>
<section class="section"><div class="wrap"><div class="prose">
<h2>1. The core promise</h2>
<p>PaperKit processes your documents, images and scans <strong>entirely on your device</strong>, whether that is your Android phone or your Windows computer. The app contains no file-upload feature and operates no file server. Files you open are read into local memory, processed, and saved back to your device. They are not transmitted to us or to any third party.</p>
<p>The Windows desktop app goes further: it runs fully offline and does not even create an account or contact a server, so on desktop there is no personal data collected at all.</p>
<h2>2. What is stored on your device</h2>
<ul>
<li><strong>Preferences:</strong> theme, accent, layout and other appearance settings.</li>
<li><strong>Usage history:</strong> which tools you used and how often, used only to sort your home screen. You can reset it in Settings.</li>
<li><strong>Notification state:</strong> which announcements you have read or deleted locally.</li>
<li><strong>Processed files:</strong> outputs are saved where you choose (or the app's cache for previews). Clearing the app's storage removes them.</li>
</ul>
<h2>3. Optional account</h2>
<p>You can browse all tools without an account. If you sign in, we store your email address and basic profile (name, profession if you add it) in our authentication provider (Supabase) so your account works across installs. <strong>Files are never part of your account.</strong> You can delete your account by contacting us.</p>
<h2>4. Notifications</h2>
<p>If you allow notification permission, the app may show announcements published by the developer (new features, tips). The permission is requested at most once; denying it is respected permanently. Notification content contains no personal data.</p>
<h2>5. Updates</h2>
<p>The app checks a public update configuration (version, notes, download URL, checksum). This request contains no personal information. Update downloads are verified with SHA-256 before installation.</p>
<h2>6. Analytics and advertising</h2>
<p>PaperKit contains <strong>no advertising SDKs, no third-party analytics and no trackers</strong>. We do not profile you, sell data, or share data with advertisers. Aggregate, non-identifying events (such as “a tool was used”) may be counted to understand which tools matter; these never include file names or content.</p>
<h2>7. Permissions</h2>
<ul>
<li><strong>Files you pick or share:</strong> the app only accesses files you explicitly select or share into it.</li>
<li><strong>Notifications (optional):</strong> for announcements, as described above.</li>
<li><strong>Install packages (optional):</strong> used only to hand a verified update APK to Android's installer.</li>
</ul>
<h2>8. Children</h2>
<p>PaperKit is a general-audience utility. It does not knowingly collect personal information from children; the optional account requires an email address and is intended for users who can consent under local law.</p>
<h2>9. Changes and contact</h2>
<p>If this policy changes materially, the updated date above changes and the app's About screen reflects it. Questions or deletion requests: <a href="mailto:{DEV_EMAIL}">{DEV_EMAIL}</a> or the <a href="contact.html">contact page</a>.</p>
</div></div></section>
'''
    return layout(path='privacy.html', title='PaperKit privacy policy, your files never leave your phone',
                  desc='PaperKit privacy policy: on-device processing, no file uploads, no ads or trackers, optional account details, notification and update behavior explained.',
                  keywords='PaperKit privacy policy, offline PDF privacy, no upload PDF app, PaperKit data safety',
                  body=body, ld=[crumbs_ld([('Home', ''), ('Privacy', 'privacy.html')])])

# ---------------------------------------------------------------- TERMS
def terms():
    body = subhero('Terms of use',
                   f'Last updated {TODAY}. Plain-language terms for a free utility app.',
                   crumbs_html([('Home', 'index.html'), ('Terms', 'terms.html')])) + f'''
<section class="section"><div class="wrap"><div class="prose">
<h2>1. Acceptance</h2>
<p>By installing or using PaperKit (“the app”), you agree to these terms. If you do not agree, please uninstall the app.</p>
<h2>2. License</h2>
<p>PaperKit is free for personal and commercial use. You may install it on devices you own or control and use its output files for any lawful purpose. You may not reverse-engineer, repackage or redistribute modified versions of the APK as if they were official.</p>
<h2>3. Your files, your responsibility</h2>
<p>The app processes files you provide. You are responsible for having the rights to use those files and for verifying outputs before relying on them, for example, checking that a compressed PDF is still readable before submitting it to a portal, or that a merged document is in the required order.</p>
<h2>4. No warranty</h2>
<p>The app is provided “as is”, without warranty of any kind. While every tool is tested before release, we cannot guarantee uninterrupted operation, fitness for a particular purpose, or compatibility with every file ever created. Always keep originals of important documents.</p>
<h2>5. Limitation of liability</h2>
<p>To the maximum extent permitted by law, the developer is not liable for indirect, incidental or consequential damages arising from use of the app, including lost data or missed deadlines. Your sole remedy for dissatisfaction is to stop using the app.</p>
<h2>6. Accounts and acceptable use</h2>
<p>If you create an account, keep your credentials secure. Do not attempt to disrupt the service, access other users' data, or abuse admin features. We may suspend accounts that do.</p>
<h2>7. Updates and changes</h2>
<p>The app may offer updates; installing them is your choice. Features may evolve between versions. These terms may be updated with the date above; continued use after a change constitutes acceptance.</p>
<h2>8. Governing law and contact</h2>
<p>These terms are governed by the laws of India. Questions: <a href="mailto:{DEV_EMAIL}">{DEV_EMAIL}</a>.</p>
</div></div></section>
'''
    return layout(path='terms.html', title='PaperKit terms of use',
                  desc='Terms of use for the free PaperKit Android app: license, your responsibilities, warranty disclaimer, liability limits and account rules.',
                  keywords='PaperKit terms, PaperKit license, PaperKit terms of use',
                  body=body, ld=[crumbs_ld([('Home', ''), ('Terms', 'terms.html')])])

# ---------------------------------------------------------------- CONTACT
def contact():
    body = subhero('Contact and support',
                   'Bug reports, tool requests and questions all reach the developer directly, usually answered within a day.',
                   crumbs_html([('Home', 'index.html'), ('Contact', 'contact.html')])) + f'''
<section class="section"><div class="wrap">
<div class="contactgrid">
  <a class="contactcard" href="mailto:{DEV_EMAIL}" data-reveal><div class="contactcard__ic">{icon('mail', 24)}</div><h2 class="h3like">Email</h2><p>{DEV_EMAIL}<br>Best for bug reports, include your app version from Settings → About.</p><span class="more">Send email {icon('arrow', 14)}</span></a>
  <a class="contactcard" href="https://wa.me/919546983729" rel="noopener" data-reveal data-delay="1"><div class="contactcard__ic">{icon('chat', 24)}</div><h2 class="h3like">WhatsApp</h2><p>Quick questions and feedback.<br>+91 95469 83729</p><span class="more">Open WhatsApp {icon('arrow', 14)}</span></a>
  <a class="contactcard" href="https://github.com/erabhishek12" rel="noopener" data-reveal><div class="contactcard__ic">{icon('github', 24)}</div><h2 class="h3like">GitHub</h2><p>Follow the developer's other projects and open issues.</p><span class="more">View profile {icon('arrow', 14)}</span></a>
  <a class="contactcard" href="https://buymeacoffee.com/im_er_abhishek" rel="noopener" data-reveal data-delay="1"><div class="contactcard__ic">{icon('coffee', 24)}</div><h2 class="h3like">Support the project</h2><p>PaperKit is free. If it saved you time, a coffee keeps updates coming.</p><span class="more">Buy a coffee {icon('arrow', 14)}</span></a>
</div>
<div class="callout" style="max-width:820px;margin:30px auto 0" data-reveal><b>Reporting a bug?</b> Include your PaperKit version (Settings → About and legal), your Android version, the tool you used, and what you expected versus what happened. Screenshots help a lot.</div>
</div></section>
'''
    return layout(path='contact.html', title='Contact PaperKit, support, bug reports and tool requests',
                  desc='Reach the PaperKit developer directly by email or WhatsApp for support, bug reports and feature requests. Response usually within a day.',
                  keywords='PaperKit support, PaperKit contact, report PaperKit bug, PaperKit help',
                  body=body, ld=[crumbs_ld([('Home', ''), ('Contact', 'contact.html')]),
                                          {'@context': 'https://schema.org', '@type': 'ContactPage', 'name': 'Contact PaperKit', 'url': SITE + '/contact.html'}])

# ---------------------------------------------------------------- 404
def notfound():
    body = f'''
<section class="subhero" style="min-height:72vh;display:flex;align-items:center">
  <div class="wrap">
    <h1>This page doesn't exist</h1>
    <p style="margin-bottom:26px">The link may be old or mistyped. Everything else is still here, all 99 tools included.</p>
    <div style="display:flex;gap:14px;flex-wrap:wrap">
      <a class="btn btn--white" href="/index.html">Back to home</a>
      <a class="btn btn--ink" href="/tools.html">Browse tools</a>
    </div>
  </div>
</section>'''
    return layout(path='404.html', title='Page not found, PaperKit', desc='This page does not exist. Head back to PaperKit home or browse all 99 tools.',
                  keywords='', body=body, noindex=True)
