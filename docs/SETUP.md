# Installation and first run

Download release assets from https://github.com/erabhishek12/PaperKit/releases/tag/v1.15.0 and verify `SHA256SUMS.txt` before running them.

## Android

Install `PaperKit-1.15.apk` on Android 6.0 or newer. Your browser may ask whether to keep an APK and Android may ask you to allow installations from that specific source. Disable that source permission again after installing if you do not need it.

If Play Protect flags the file, inspect the warning, confirm the source and checksum, and do not proceed if malware is detected or the warning cannot be explained. Do not disable Play Protect globally. Sideloading and a checksum match are not proof that an application is safe.

The illustrated guide is [promo/setup-android.html](../promo/setup-android.html), deployed at https://paperkittoll.netlify.app/setup-android.html after the website update is deployed.

## Windows

Run `PaperKit-Desktop-1.15.0.exe` on Windows 10/11 x64. It is a portable app, not a traditional setup installer. First launch extracts bundled resources. The executable is not code-signed, so SmartScreen can display an unknown-publisher warning. Verify the official source and hash, inspect the warning, and proceed only if you trust the file. Never disable Defender or SmartScreen globally.

```powershell
Get-FileHash .\PaperKit-Desktop-1.15.0.exe -Algorithm SHA256
```

The illustrated guide is [promo/setup-windows.html](../promo/setup-windows.html). `Ctrl+O` opens files; exports use native Save As.

## Everyday usage

Choose a tool → add files → set options → run → save/share. See [how-to-use](../promo/how-to-use.html).

The website includes **18 images: six app captures and twelve labelled reference-screen recreations**. OS dialog wording and available actions can vary. No fabricated OS dialog is presented as a real device capture.
