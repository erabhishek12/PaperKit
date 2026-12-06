package com.paperkit.app;

import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.os.Bundle;
import android.provider.OpenableColumns;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;

/**
 * PaperKit native shell.
 *
 * Beyond the default Capacitor bridge this handles "Open with" / "Share to"
 * intents (ACTION_VIEW / SEND / SEND_MULTIPLE) for PDFs and images: it copies the
 * incoming content:// stream into the app cache and dispatches a
 * `paperkit:open-file` CustomEvent to the web layer, which routes the file(s) to a
 * suitable tool. The auth deep link (paperkit://auth-callback) is handled by the
 * Capacitor App plugin (appUrlOpen / getLaunchUrl) and is NOT touched here.
 *
 * NOTE: requires an Android SDK build + on-device verification (chooser entry,
 * cold-start and warm-start delivery, scoped-storage read). See AUDIT.md §5.
 */
public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        handleIncoming(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncoming(intent);
    }

    private void handleIncoming(Intent intent) {
        if (intent == null) return;
        String action = intent.getAction();
        if (action == null) return;

        // Leave the custom-scheme auth callback to the Capacitor App plugin.
        Uri data = intent.getData();
        if (Intent.ACTION_VIEW.equals(action) && data != null && "paperkit".equals(data.getScheme())) {
            return;
        }

        List<Uri> uris = new ArrayList<>();
        if (Intent.ACTION_VIEW.equals(action) && data != null) {
            uris.add(data);
        } else if (Intent.ACTION_SEND.equals(action)) {
            Uri stream = intent.getParcelableExtra(Intent.EXTRA_STREAM);
            if (stream != null) uris.add(stream);
        } else if (Intent.ACTION_SEND_MULTIPLE.equals(action)) {
            ArrayList<Uri> streams = intent.getParcelableArrayListExtra(Intent.EXTRA_STREAM);
            if (streams != null) uris.addAll(streams);
        }
        if (uris.isEmpty()) return;

        try {
            JSONArray files = new JSONArray();
            File dir = new File(getCacheDir(), "openwith");
            if (!dir.exists()) dir.mkdirs();
            for (Uri uri : uris) {
                String name = displayName(uri);
                String mime = getContentResolver().getType(uri);
                if (mime == null) mime = guessMime(name);
                File out = new File(dir, System.currentTimeMillis() + "_" + name);
                if (copy(uri, out)) {
                    JSONObject f = new JSONObject();
                    f.put("path", "openwith/" + out.getName()); // relative to Directory.Cache
                    f.put("name", name);
                    f.put("mime", mime);
                    files.put(f);
                }
            }
            if (files.length() == 0) return;
            JSONObject payload = new JSONObject();
            payload.put("files", files);
            payload.put("token", String.valueOf(System.currentTimeMillis()));
            dispatchWhenReady(payload.toString(), 0);
        } catch (Exception ignored) {
            // Never crash the shell on a malformed incoming intent.
        }
    }

    // The WebView may still be loading on a cold start; retry a few times so the
    // web listener (registered in initNativeShell) reliably receives the event.
    private void dispatchWhenReady(final String json, final int attempt) {
        final WebView webView = getBridge() != null ? getBridge().getWebView() : null;
        if (webView == null) {
            if (attempt < 12) webViewPostDelayed(() -> dispatchWhenReady(json, attempt + 1), 400);
            return;
        }
        final String js = "window.dispatchEvent(new CustomEvent('paperkit:open-file',{detail:" + json + "}));";
        webView.post(() -> webView.evaluateJavascript(js, null));
        if (attempt < 4) webViewPostDelayed(() -> {
            WebView wv = getBridge() != null ? getBridge().getWebView() : null;
            if (wv != null) wv.evaluateJavascript(js, null);
        }, 700L * (attempt + 1));
    }

    private void webViewPostDelayed(Runnable r, long ms) {
        WebView wv = getBridge() != null ? getBridge().getWebView() : null;
        if (wv != null) wv.postDelayed(r, ms);
    }

    private String displayName(Uri uri) {
        String name = null;
        if ("content".equals(uri.getScheme())) {
            try (Cursor c = getContentResolver().query(uri, null, null, null, null)) {
                if (c != null && c.moveToFirst()) {
                    int idx = c.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                    if (idx >= 0) name = c.getString(idx);
                }
            } catch (Exception ignored) {}
        }
        if (name == null) name = uri.getLastPathSegment();
        if (name == null) name = "file";
        return name.replaceAll("[^A-Za-z0-9._-]", "_");
    }

    private String guessMime(String name) {
        String n = name.toLowerCase();
        if (n.endsWith(".pdf")) return "application/pdf";
        if (n.endsWith(".png")) return "image/png";
        if (n.endsWith(".jpg") || n.endsWith(".jpeg")) return "image/jpeg";
        if (n.endsWith(".webp")) return "image/webp";
        return "application/octet-stream";
    }

    private boolean copy(Uri uri, File out) {
        try (InputStream in = getContentResolver().openInputStream(uri);
             OutputStream os = new FileOutputStream(out)) {
            if (in == null) return false;
            byte[] buf = new byte[8192];
            int n;
            while ((n = in.read(buf)) > 0) os.write(buf, 0, n);
            return true;
        } catch (Exception e) {
            return false;
        }
    }
}
