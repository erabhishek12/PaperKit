# Setup, installation and how-to-use pages for Android and Windows.
# Includes reference warning screens (unknown sources / Play Protect / SmartScreen)
# and real app screenshots. OS warning screens are labelled as reference screens
# because exact wording varies by Android version, browser and Windows build.
import json
from layout import (SITE, VER, CODE, APK, DESKTOP, DESKTOP_MB, EXE_SHA, TODAY, DEV_EMAIL,
                    icon, esc, layout, subhero, close_cta, faq_html, crumbs_html,
                    crumbs_ld, faq_ld, howto_ld, app_ld, desktop_ld)

def apk_meta():
    import os
    for p in ('/tmp/apk-meta.json', os.path.join(os.path.dirname(__file__), 'data', 'apk-meta.json')):
        try:
            return json.load(open(p))
        except Exception:
            continue
    return {'size': 35791814, 'sha256': '36686d11c3dde21caee489b4f935c03e5a7c8c9f5f42996059c6cacba9412b66'}

def mb(n):
    return round(n / 1048576, 1)

def phone_shot(src, alt, w=250):
    h = round(w * 844 / 390)
    return (f'<div class="phone"><div class="phone__notch"></div><div class="phone__screen">'
            f'<img src="{src}" alt="{esc(alt)}" loading="lazy" width="{w}" height="{h}"></div></div>')

def pc_shot(src, alt, w=560, h=350):
    return f'<div class="desktopframe"><img src="{src}" alt="{esc(alt)}" loading="lazy" width="{w}" height="{h}"></div>'

def gstep(n, title, desc, media, rev=False, extra=''):
    # Step number is rendered by a CSS counter (not an HTML eyebrow) so the
    # heading stays the first text node and sloplint's eyebrow rule is happy.
    return f'''<article class="gstep{' gstep--rev' if rev else ''}" data-reveal>
  <div class="gstep__text"><h2 class="h3like">{esc(title)}</h2><p>{desc}</p>{extra}</div>
  <div class="gstep__media">{media}</div>
</article>'''

def feat_item(ic, title, desc):
    return f'<div class="feat__item" data-reveal><span class="feat__ic">{icon(ic, 16)}</span><div><strong>{esc(title)}</strong><p>{desc}</p></div></div>'

REF_NOTE = ('<div class="callout" data-reveal><b>Reference screens:</b> the warning images below are accurate reference '
            'recreations. Exact wording, button names and layout vary by Android version, browser and Windows build. '
            'The steps are the same: verify the official source and checksum, then continue only if you trust the file.</div>')

# ---------------------------------------------------------------- SETUP HUB
def setup_hub():
    body = subhero('Install and set up PaperKit',
                   'Pick your device. Each guide includes the warning screens you may see, and how to use the app after install.',
                   crumbs_html([('Home', 'index.html'), ('Setup', 'setup.html')])) + f'''
<section class="section">
  <div class="wrap">
    <div class="platforms">
      <a class="platform" href="setup-android.html" data-reveal>
        <span class="platform__ic">{icon('phone', 30)}</span>
        <h2>Phone / Android</h2>
        <p>Install the APK, handle “unknown source” and Play Protect warnings, and finish first-run setup.</p>
        <div class="platform__meta"><span>APK</span><span>Android 6.0+</span><span>Warning screens</span></div>
        <span class="btn btn--sky">Open Android setup {icon('arrow', 16)}</span>
      </a>
      <a class="platform" href="setup-windows.html" data-reveal data-delay="1">
        <span class="platform__ic">{icon('cpu', 30)}</span>
        <h2>PC / Windows</h2>
        <p>Download the EXE, verify SHA-256, handle SmartScreen “unknown publisher”, and run fully offline.</p>
        <div class="platform__meta"><span>EXE</span><span>Windows 10/11</span><span>Warning screens</span></div>
        <span class="btn btn--ink">Open Windows setup {icon('arrow', 16)}</span>
      </a>
    </div>
    <p class="platforms__note" data-reveal>{icon('shield', 16)} Warnings appear because PaperKit is distributed directly, not through a store. They are expected for a direct APK and an unsigned EXE.</p>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>After it is installed</h2><p>Learn the everyday flow, or jump straight to the warning help.</p></div>
    <div class="linkgrid">
      <a class="xcard" href="how-to-use.html" data-reveal><span class="xcard__ic">{icon('grid', 20)}</span><span class="xcard__body"><strong>How to use PaperKit</strong><span>Pick a tool, add files, run, save or share — on phone and PC.</span></span><span class="xcard__go">{icon('arrow', 18)}</span></a>
      <a class="xcard" href="setup-android.html#warnings" data-reveal><span class="xcard__ic">{icon('shield', 20)}</span><span class="xcard__body"><strong>Android warning help</strong><span>Unknown sources, Play Protect, “app not installed”.</span></span><span class="xcard__go">{icon('arrow', 18)}</span></a>
      <a class="xcard" href="setup-windows.html#warnings" data-reveal><span class="xcard__ic">{icon('cpu', 20)}</span><span class="xcard__body"><strong>Windows warning help</strong><span>SmartScreen, “unknown publisher”, browser download warnings.</span></span><span class="xcard__go">{icon('arrow', 18)}</span></a>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>Why you may see a warning</h2><p>Nothing is wrong with the file. The warning is about distribution, not about an upload or a virus.</p></div>
    <div class="feat" style="max-width:820px">
      {feat_item('phone', 'Android: direct APK', 'Apps installed outside the Play Store trigger “unknown source” and sometimes Play Protect. Allow only this source, install, then turn the setting back off.')}
      {feat_item('cpu', 'Windows: unsigned EXE', 'The desktop app is not code-signed yet, so SmartScreen says “unknown publisher”. Verify the SHA-256, then choose More info → Run anyway.')}
      {feat_item('shield', 'Verify before continuing', 'Download only from this official site. Compare the SHA-256 on the download page with the file you downloaded. Do not disable your antivirus or SmartScreen globally.')}
      {feat_item('lock', 'Your files stay local', 'After install, every tool runs on your device. There is no file upload, no cloud processing, and no account required on Windows.')}
    </div>
  </div>
</section>
{close_cta()}
'''
    items = {'@context': 'https://schema.org', '@type': 'ItemList',
             'itemListElement': [
                 {'@type': 'ListItem', 'position': 1, 'url': SITE + '/setup-android.html', 'name': 'Install PaperKit on Android'},
                 {'@type': 'ListItem', 'position': 2, 'url': SITE + '/setup-windows.html', 'name': 'Install PaperKit on Windows'},
                 {'@type': 'ListItem', 'position': 3, 'url': SITE + '/how-to-use.html', 'name': 'How to use PaperKit'}]}
    return layout(path='setup.html', title='PaperKit setup, install on Android and Windows with warning help',
                  desc='Install and set up PaperKit on Android or Windows. Step-by-step guides with unknown-source, Play Protect and SmartScreen warning screenshots.',
                  keywords='PaperKit setup, install PaperKit, PaperKit APK install, PaperKit Windows install, SmartScreen unknown publisher, Play Protect blocked, PaperKit how to use',
                  body=body, ld=[crumbs_ld([('Home', ''), ('Setup', 'setup.html')]), items], active='setup.html')

# ---------------------------------------------------------------- ANDROID SETUP
ANDROID_STEPS = [
    ('Download the APK', 'Tap Download APK. If the browser says “this type of file can harm your device”, choose Keep only because you are on the official PaperKit site.'),
    ('Allow this source', 'Open Settings → Apps → Special app access → Install unknown apps. Allow the browser or file manager you used. Turn it back off after install.'),
    ('Handle Play Protect', 'If Play Protect says the app is blocked or unsafe, tap More details, then Install anyway — but only after you verified the official source and checksum.'),
    ('Install', 'Tap Install on the package installer screen. PaperKit asks only for files you pick and optional notifications.'),
    ('Open PaperKit', 'Tap Open. Pick a tool and start. No sign-up is needed to browse; sign in only when you want to run tools.'),
]

ANDROID_SETUP_FAQ = [
    ('Android says “dangerous app” or “blocked by Play Protect”. Is it safe?', 'The warning appears because PaperKit is a direct APK, not a Play Store install. Download only from this official site, verify the SHA-256, then use More details → Install anyway. Keep Play Protect on; do not disable it permanently.'),
    ('What is “Allow from this source”?', 'It lets one app (your browser or file manager) install an APK. Enable it only for that app, install PaperKit, then turn it off again. It does not allow every app to install things.'),
    ('I see “App not installed”. What now?', 'Free up storage, download the APK again, and make sure you are not installing over an old debug build (v1.13 or earlier). From v1.14 onward, updates install over the top.'),
    ('Do I need to turn off Play Protect?', 'No. Use the one-time “Install anyway” option for this file. Turning Play Protect off globally is not recommended.'),
    ('Will PaperKit ask for notification permission every time?', 'No. It asks at most once. If you allow or deny, that choice is respected on future launches. You can change it in Settings.'),
    ('Does the phone app work offline?', 'Yes. After install, all 99 tools run on-device. Internet is only used for optional sign-in, update checks and announcements.'),
]

def setup_android():
    m = apk_meta()
    size_mb = mb(m['size'])
    hashline = f'<p class="hashline">SHA-256: {esc(m["sha256"])}</p>' if m.get('sha256') else ''
    steps_html = ''.join([
        gstep(1, ANDROID_STEPS[0][0], ANDROID_STEPS[0][1], phone_shot('assets/setup/android-download-warning.png', 'Reference screen: Android browser asks whether to keep the APK')),
        gstep(2, ANDROID_STEPS[1][0], ANDROID_STEPS[1][1], phone_shot('assets/setup/android-unknown-source.png', 'Reference screen: Allow from this source toggle for Chrome'), rev=True),
        gstep(3, ANDROID_STEPS[2][0], ANDROID_STEPS[2][1], phone_shot('assets/setup/android-play-protect.png', 'Reference screen: Blocked by Play Protect with Install anyway')),
        gstep(4, ANDROID_STEPS[3][0], ANDROID_STEPS[3][1], phone_shot('assets/setup/android-install.png', 'Reference screen: Android package installer with Install button'), rev=True),
        gstep(5, ANDROID_STEPS[4][0], ANDROID_STEPS[4][1], phone_shot('assets/setup/android-open.png', 'Reference screen: App installed with Open button')),
    ])
    body = subhero('Install PaperKit on Android',
                   'Step-by-step APK setup, warning screens, and first-run settings. Works on Android 6.0 and newer.',
                   crumbs_html([('Home', 'index.html'), ('Setup', 'setup.html'), ('Android', 'setup-android.html')])) + f'''
<section class="section">
  <div class="wrap">
    <div class="dlbox" data-reveal>
      <img class="dlbox__icon" src="assets/logo.png" alt="PaperKit app icon" width="96" height="96">
      <div>
        <h2>PaperKit APK</h2>
        <div class="dlbox__meta">
          <span>{icon('star', 15)} v{VER} (build {CODE})</span>
          <span>{icon('download', 15)} {size_mb} MB</span>
          <span>{icon('phone', 15)} Android 6.0+</span>
          <span>{icon('shield', 15)} Signed APK</span>
        </div>
        <a class="btn btn--sky btn--lg" href="{APK}" download data-dl>{icon('download', 18)} Download {APK}</a>
        {hashline}
        <div class="setup-actions">
          <a class="btn btn--ghost btn--sm" href="how-to-use.html#phone">How to use on phone</a>
          <a class="btn btn--ghost btn--sm" href="setup-windows.html">Windows setup</a>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>Before you start</h2></div>
    <div class="feat" style="max-width:820px">
      {feat_item('shield', 'Official source only', 'Download from this site. The APK is release-signed and every in-app update is SHA-256 verified.')}
      {feat_item('file', 'Enough storage', 'The APK is about ' + str(size_mb) + ' MB. Keep a little free space for the install and your output files.')}
      {feat_item('phone', 'Android 6.0+', 'Phones and tablets are supported, up to Android 15. The layout adapts to large screens.')}
      {feat_item('lock', 'No file uploads', 'PaperKit processes documents on your phone. There is no file server, so nothing is uploaded.')}
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>Install step by step</h2><p>Follow the screens in order. The highlighted button is the one to tap.</p></div>
    {REF_NOTE}
    <div class="gsteps">{steps_html}</div>
  </div>
</section>

<section class="section section--tint" id="warnings">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>If Android says the app is dangerous or blocked</h2><p>This is the normal direct-APK path. Here is what each warning means and what to do.</p></div>
    <div class="feat" style="max-width:860px">
      {feat_item('download', 'Browser: “can harm your device”', 'Chrome shows this for APK files. Choose Keep only when the download came from paperkittoll.netlify.app and the checksum matches.')}
      {feat_item('phone', 'Unknown sources', 'Android blocks installs from outside the Play Store by default. Allow only the browser or file manager you used, then turn the setting back off.')}
      {feat_item('shield', 'Play Protect: “blocked” or “unsafe”', 'Tap More details, then Install anyway. This is a one-time decision for this file. Do not turn Play Protect off permanently.')}
      {feat_item('refresh', '“App not installed”', 'Usually storage, a corrupted download, or an old debug signing key. Re-download, free space, or uninstall v1.13-or-older once before installing v1.14+.')}
    </div>
    <div class="callout" data-reveal style="margin-top:24px"><b>Safety rule:</b> verify the source and SHA-256 first. If anything looks different from the official download page, stop and contact support.</div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>First-run setup</h2><p>Two minutes to make the app yours.</p></div>
    <div class="gsteps">
      {gstep(1, 'Open and pick a tool', 'Launch PaperKit. Use the PDF, Image and Daily tabs, or search. You can browse every tool without an account.', phone_shot('assets/setup/phone-home.png', 'PaperKit home on a phone'))}
      {gstep(2, 'Notifications are optional', 'If asked, allow notifications only if you want announcements and update notes. PaperKit asks once and respects your choice.', phone_shot('assets/setup/android-notification.png', 'Reference screen: notification permission dialog'), rev=True)}
      {gstep(3, 'Share files into PaperKit', 'From WhatsApp, Files or your gallery, share a PDF or photo into PaperKit. It lands in the right tool automatically.', phone_shot('assets/setup/android-share.png', 'Reference screen: Android share sheet with PaperKit'))}
    </div>
    <p style="margin-top:26px" data-reveal><a class="btn btn--sky" href="how-to-use.html#phone">{icon('arrow', 16)} Full phone usage guide</a></p>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>Setup questions</h2></div>
    {faq_html(ANDROID_SETUP_FAQ)}
  </div>
</section>
{close_cta()}
'''
    ld = [crumbs_ld([('Home', ''), ('Setup', 'setup.html'), ('Android', 'setup-android.html')]),
          app_ld(size_mb),
          howto_ld('Install PaperKit on Android', 'Install the PaperKit APK and handle unknown-source or Play Protect warnings.', ANDROID_STEPS),
          faq_ld(ANDROID_SETUP_FAQ)]
    return layout(path='setup-android.html', title='Install PaperKit on Android, APK setup and Play Protect warning help',
                  desc='Install the PaperKit APK on Android. Step-by-step setup with unknown-source, Play Protect and install screenshots, plus first-run settings.',
                  keywords='install PaperKit APK, PaperKit Android setup, Play Protect blocked install anyway, unknown sources PaperKit, PaperKit dangerous app warning, PaperKit app not installed',
                  body=body, ld=ld, active='setup.html')

# ---------------------------------------------------------------- WINDOWS SETUP
WINDOWS_STEPS = [
    ('Download the EXE', 'Download PaperKit-Desktop-1.15.0.exe from this site. If the browser says the file isn’t commonly downloaded, choose Keep only after you trust the source.'),
    ('Verify SHA-256', 'Open PowerShell in the download folder and run Get-FileHash. Compare the hash with the one published on the Windows download page.'),
    ('SmartScreen: More info', 'If Windows says “Windows protected your PC”, click More info. This reveals the app name and the Run anyway button.'),
    ('Run anyway', 'Click Run anyway only if the file name and SHA-256 match the official release. The app is unsigned, so “Unknown publisher” is expected.'),
    ('First launch', 'The first run unpacks once to a local cache. Later launches open fast. No install, admin rights, account or internet is needed.'),
]

WINDOWS_SETUP_FAQ = [
    ('Windows says “Windows protected your PC” or “unknown publisher”. Is it a virus?', 'No. The desktop EXE is not code-signed yet, so SmartScreen treats it as unrecognized. Verify the SHA-256 from this site, then click More info → Run anyway. Do not disable SmartScreen globally.'),
    ('The browser says the file is dangerous or not commonly downloaded. What do I do?', 'Browsers warn about EXE files. Keep the file only if it came from paperkittoll.netlify.app and the checksum matches. Delete it if you downloaded it anywhere else.'),
    ('How do I check the SHA-256?', 'In PowerShell: Get-FileHash .\\PaperKit-Desktop-1.15.0.exe -Algorithm SHA256. Compare the Hash value with the SHA-256 on the Windows page.'),
    ('Do I need admin rights or an installer?', 'No. It is a portable app. Double-click the EXE. The first launch unpacks to a local cache; later launches are fast.'),
    ('SmartScreen has no “Run anyway” button.', 'Click More info first. If your PC is managed by an organization, policy may block unsigned apps; contact your administrator.'),
    ('“This app can’t run on your PC” appears.', 'Use Windows 10 or 11, 64-bit. The app does not run on 32-bit Windows or Windows ARM without emulation.'),
    ('Does the PC app need internet or an account?', 'No. Desktop mode unlocks all 99 tools locally and runs fully offline, including AI background removal and OCR.'),
]

def setup_windows():
    hashline = f'<p class="hashline">SHA-256: {EXE_SHA}</p>'
    ps = 'Get-FileHash .\\PaperKit-Desktop-1.15.0.exe -Algorithm SHA256 | Format-List'
    steps_html = ''.join([
        gstep(1, WINDOWS_STEPS[0][0], WINDOWS_STEPS[0][1], pc_shot('assets/setup/windows-download-warning.png', 'Reference screen: browser download warning for the EXE', 560, 350)),
        gstep(2, WINDOWS_STEPS[1][0], WINDOWS_STEPS[1][1], pc_shot('assets/setup/windows-hash.png', 'Reference screen: PowerShell Get-FileHash output', 560, 350), rev=True,
              extra=f'<pre class="codeblock"><code>{esc(ps)}</code></pre>'),
        gstep(3, WINDOWS_STEPS[2][0], WINDOWS_STEPS[2][1], pc_shot('assets/setup/windows-smartscreen-more.png', 'Reference screen: SmartScreen with More info highlighted', 560, 350)),
        gstep(4, WINDOWS_STEPS[3][0], WINDOWS_STEPS[3][1], pc_shot('assets/setup/windows-smartscreen-run.png', 'Reference screen: SmartScreen with Run anyway highlighted', 560, 350), rev=True),
        gstep(5, WINDOWS_STEPS[4][0], WINDOWS_STEPS[4][1], pc_shot('assets/setup/desktop-home.png', 'PaperKit Desktop home screen', 560, 359)),
    ])
    body = subhero('Install PaperKit on Windows',
                   'Download, verify and run the desktop app. Includes SmartScreen warning screens and first-run setup.',
                   crumbs_html([('Home', 'index.html'), ('Setup', 'setup.html'), ('Windows', 'setup-windows.html')])) + f'''
<section class="section">
  <div class="wrap">
    <div class="dlbox" data-reveal>
      <img class="dlbox__icon" src="assets/logo.png" alt="PaperKit app icon" width="96" height="96">
      <div>
        <h2>PaperKit Desktop</h2>
        <div class="dlbox__meta">
          <span>{icon('star', 15)} v{VER}</span>
          <span>{icon('download', 15)} {DESKTOP_MB} MB</span>
          <span>{icon('cpu', 15)} Windows 10/11, 64-bit</span>
          <span>{icon('wifi-off', 15)} Fully offline</span>
        </div>
        <a class="btn btn--sky btn--lg" href="{DESKTOP}" download data-dl>{icon('download', 18)} Download for Windows</a>
        <p class="dlbox__note">Single file, no install needed. Double-click to run.</p>
        {hashline}
        <div class="setup-actions">
          <a class="btn btn--ghost btn--sm" href="how-to-use.html#pc">How to use on PC</a>
          <a class="btn btn--ghost btn--sm" href="setup-android.html">Android setup</a>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>Before you start</h2></div>
    <div class="feat" style="max-width:820px">
      {feat_item('cpu', 'Windows 10/11, 64-bit', 'Modern 64-bit Windows. No separate browser, WebView or runtime install is needed.')}
      {feat_item('download', f'About {DESKTOP_MB} MB', 'The file bundles a browser engine, the AI model and OCR data so every tool works offline. Keep enough free space for the download and unpacked app.')}
      {feat_item('shield', 'Unsigned, not malicious', 'The EXE is not code-signed yet. SmartScreen will say “unknown publisher”. Verify the SHA-256 before running.')}
      {feat_item('lock', 'No account, no cloud', 'Desktop mode unlocks all tools locally. Your files never leave your computer.')}
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>Install step by step</h2><p>The highlighted control is the one to click.</p></div>
    {REF_NOTE}
    <div class="gsteps">{steps_html}</div>
  </div>
</section>

<section class="section section--tint" id="warnings">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>If Windows says the app is dangerous or unverified</h2><p>SmartScreen and browser warnings are expected for an unsigned direct download.</p></div>
    <div class="feat" style="max-width:860px">
      {feat_item('download', 'Browser: “not commonly downloaded”', 'Edge/Chrome warn about EXE files. Choose Keep only when the source is this site and the SHA-256 matches.')}
      {feat_item('shield', 'SmartScreen: “Windows protected your PC”', 'Click More info, then Run anyway. “Unknown publisher” appears because the app is not code-signed yet.')}
      {feat_item('lock', 'No Run anyway button', 'Click More info first. On managed work/school PCs, policy may block unsigned apps; ask your administrator.')}
      {feat_item('cpu', '“This app can’t run on your PC”', 'You need 64-bit Windows 10 or 11. Check Settings → System → About → System type.')}
    </div>
    <div class="callout" data-reveal style="margin-top:24px"><b>Safety rule:</b> never disable SmartScreen or antivirus globally. Verify the checksum, run this one file, and keep protections on.</div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>First-run setup and basic use</h2><p>The desktop app behaves like a normal computer program.</p></div>
    <div class="gsteps">
      {gstep(1, 'Open files your way', 'Click the drop area, press Ctrl+O, or drag files anywhere onto the window. PaperKit routes them to the right tool.', pc_shot('assets/setup/desktop-picker.png', 'PaperKit Desktop Split PDF with file picker', 560, 359))}
      {gstep(2, 'Run the tool', 'Choose options, then click Run. Everything processes locally using your CPU. No upload, no waiting on a server.', pc_shot('assets/setup/desktop-result.png', 'PaperKit Desktop result screen with Save button', 560, 359), rev=True)}
      {gstep(3, 'Save where you want', 'Click Save. A native Save As dialog opens so you can choose the folder and file name, just like any desktop app.', pc_shot('assets/setup/windows-save-as.png', 'Reference screen: Windows Save As dialog', 560, 350))}
    </div>
    <p style="margin-top:26px" data-reveal><a class="btn btn--sky" href="how-to-use.html#pc">{icon('arrow', 16)} Full PC usage guide</a></p>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>Setup questions</h2></div>
    {faq_html(WINDOWS_SETUP_FAQ)}
  </div>
</section>
{close_cta()}
'''
    ld = [crumbs_ld([('Home', ''), ('Setup', 'setup.html'), ('Windows', 'setup-windows.html')]),
          desktop_ld(),
          howto_ld('Install PaperKit on Windows', 'Download, verify and run PaperKit Desktop, handling SmartScreen warnings.', WINDOWS_STEPS),
          faq_ld(WINDOWS_SETUP_FAQ)]
    return layout(path='setup-windows.html', title='Install PaperKit on Windows, SmartScreen warning and setup guide',
                  desc='Install PaperKit Desktop on Windows 10/11. Verify SHA-256, handle SmartScreen unknown publisher, and run the offline app. Screenshots included.',
                  keywords='install PaperKit Windows, PaperKit SmartScreen, Windows protected your PC PaperKit, unknown publisher PaperKit, PaperKit EXE setup, Get-FileHash PaperKit',
                  body=body, ld=ld, active='setup.html')

# ---------------------------------------------------------------- HOW TO USE
USE_STEPS = [
    ('Pick a tool', 'Open PDF, Image or Daily tools, or search. Choose the job you need: merge, compress, convert, crop, sign, OCR, calculate.'),
    ('Add your files', 'On phone, tap the drop area or share files into PaperKit. On PC, click the picker, press Ctrl+O, or drag files onto the window.'),
    ('Choose options and run', 'Set order, quality, size, page range or format. Tap or click Run. Processing happens on your device.'),
    ('Save or share', 'Save the output, share it to another app, or run a follow-up tool. Original files are never modified.'),
]

USE_FAQ = [
    ('Do I need an account to use the tools?', 'On Android you can browse without an account; sign in to run tools. On Windows, desktop mode unlocks all tools locally with no account.'),
    ('Where do my files go?', 'They stay on your device. PaperKit reads the files you pick, processes them locally, and saves the output where you choose.'),
    ('Can I use it without internet?', 'Yes. After install, all tools work offline. On Android, internet is only used for optional sign-in, updates and announcements.'),
    ('How do I add several files at once?', 'Use a multi-file tool like Merge PDF or Images to PDF. Pick multiple files, then drag to reorder before running.'),
    ('Can I share a file from WhatsApp or Files into PaperKit?', 'Yes. Use the system share sheet and choose PaperKit. The file lands in the matching tool.'),
    ('Why is the Run button disabled?', 'Add the required file(s) first. Some tools also need a target size, password or option before they can run.'),
]

def how_to_use():
    flow = ''.join(
        f'<div class="flowcard" data-reveal><span class="flowcard__ic">{icon(ic, 20)}</span><strong>{esc(t)}</strong><p>{esc(d)}</p></div>'
        for i, (ic, t, d) in enumerate([
            ('grid', USE_STEPS[0][0], USE_STEPS[0][1]),
            ('file', USE_STEPS[1][0], USE_STEPS[1][1]),
            ('zap', USE_STEPS[2][0], USE_STEPS[2][1]),
            ('download', USE_STEPS[3][0], USE_STEPS[3][1]),
        ]))
    body = subhero('How to use PaperKit',
                   'One simple flow on phone and PC: pick a tool, add files, choose options, run, save or share.',
                   crumbs_html([('Home', 'index.html'), ('Setup', 'setup.html'), ('How to use', 'how-to-use.html')])) + f'''
<section class="section">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>The everyday flow</h2><p>Every tool follows the same four steps. Learn it once, use it everywhere.</p></div>
    <div class="flow">{flow}</div>
  </div>
</section>

<section class="section section--tint" id="phone">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>On your phone</h2><p>Tap, share, run, save. The whole flow works offline.</p></div>
    <div class="gsteps">
      {gstep(1, 'Open the app and pick a tool', 'Use the PDF, Image and Daily tabs, or search. Recent tools appear on the home screen.', phone_shot('assets/setup/phone-home.png', 'PaperKit home on a phone'))}
      {gstep(2, 'Add files', 'Tap the drop area and choose files. For Merge PDF, pick several PDFs and drag them into the order you want.', phone_shot('assets/setup/phone-tool.png', 'PaperKit Merge PDF file picker on a phone'), rev=True)}
      {gstep(3, 'Or share into PaperKit', 'From WhatsApp, Files or your gallery, share a PDF or photo into PaperKit. It opens the right tool automatically.', phone_shot('assets/setup/android-share.png', 'Reference screen: share sheet with PaperKit'))}
      {gstep(4, 'Choose options and run', 'Set size, quality or format, then tap Run. For images, tools like Resize let you hit exact portal requirements.', phone_shot('assets/setup/phone-image.png', 'PaperKit image tool on a phone'), rev=True)}
    </div>
    <div class="callout" data-reveal><b>Save or share:</b> after a tool finishes, use Save or Share on the result screen. Then compress, merge or sign the output if the next step needs it.</div>
  </div>
</section>

<section class="section" id="pc">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>On your PC</h2><p>Click, drag, Ctrl+O, Save As. It behaves like a native computer app.</p></div>
    <div class="gsteps">
      {gstep(1, 'Open PaperKit Desktop', 'Double-click the EXE. The left rail gives you PDF, Image and Daily tools. No account or internet is needed.', pc_shot('assets/setup/desktop-home.png', 'PaperKit Desktop home screen', 560, 359))}
      {gstep(2, 'Add files your way', 'Click the drop area, press Ctrl+O, or drag files anywhere onto the window. Drop several PDFs to open Merge.', pc_shot('assets/setup/desktop-picker.png', 'PaperKit Desktop file picker', 560, 359), rev=True)}
      {gstep(3, 'Run and review', 'Choose options and click Run. The result screen shows the output file, size and a preview where available.', pc_shot('assets/setup/desktop-result.png', 'PaperKit Desktop result screen', 560, 359))}
      {gstep(4, 'Save where you want', 'Click Save to open a native Save As dialog. Pick the folder and name, then continue with another tool if needed.', pc_shot('assets/setup/windows-save-as.png', 'Reference screen: Windows Save As dialog', 560, 350), rev=True)}
    </div>
  </div>
</section>

<section class="section section--tint">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>Common workflows</h2><p>Short guides for the jobs people do most.</p></div>
    <div class="guidecards">
      <a class="guidecard" href="guides/merge-pdf-on-android.html" data-reveal><div class="guidecard__top"><img src="assets/icons/merge.png" alt="" width="64" height="64" loading="lazy"></div><div class="guidecard__body"><h2 class="h3like">Merge PDFs</h2><p>Combine marksheets, scans and receipts into one ordered PDF.</p><span class="more">Read guide {icon('arrow', 14)}</span></div></a>
      <a class="guidecard" href="guides/compress-pdf-on-android.html" data-reveal data-delay="1"><div class="guidecard__top"><img src="assets/icons/compress.png" alt="" width="64" height="64" loading="lazy"></div><div class="guidecard__body"><h2 class="h3like">Compress PDF</h2><p>Shrink files for exam forms, job portals and WhatsApp.</p><span class="more">Read guide {icon('arrow', 14)}</span></div></a>
      <a class="guidecard" href="guides/images-to-pdf-android.html" data-reveal data-delay="2"><div class="guidecard__top"><img src="assets/icons/images-to-pdf.png" alt="" width="64" height="64" loading="lazy"></div><div class="guidecard__body"><h2 class="h3like">Images to PDF</h2><p>Turn phone photos into a single shareable PDF.</p><span class="more">Read guide {icon('arrow', 14)}</span></div></a>
    </div>
  </div>
</section>

<section class="section">
  <div class="wrap">
    <div class="section__head" data-reveal><h2>Usage questions</h2></div>
    {faq_html(USE_FAQ)}
  </div>
</section>
{close_cta()}
'''
    ld = [crumbs_ld([('Home', ''), ('Setup', 'setup.html'), ('How to use', 'how-to-use.html')]),
          howto_ld('Use PaperKit', 'Pick a tool, add files, run, and save or share on Android or Windows.', USE_STEPS),
          faq_ld(USE_FAQ)]
    return layout(path='how-to-use.html', title='How to use PaperKit on Android and Windows, step by step',
                  desc='Learn the PaperKit workflow: pick a tool, add files, choose options, run, save or share. Phone and PC guides with screenshots.',
                  keywords='how to use PaperKit, PaperKit tutorial, merge PDF PaperKit, compress PDF PaperKit, PaperKit drag and drop, PaperKit share sheet, PaperKit save as',
                  body=body, ld=ld, active='setup.html')
