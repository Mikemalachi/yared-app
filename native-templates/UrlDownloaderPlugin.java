package com.yared.hymntracker;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/**
 * Downloads an audio link natively, straight to a cache file. The web page
 * can't fetch most audio links itself (Google Drive, Telegram, etc. don't
 * send CORS headers, so the browser blocks the read even though the <audio>
 * tag can still play them). Native code isn't subject to CORS. The bytes
 * never cross the plugin bridge: JS reads the file back through
 * Capacitor.convertFileSrc(), which streams, so large files are fine.
 */
@CapacitorPlugin(name = "UrlDownloader")
public class UrlDownloaderPlugin extends Plugin {
    private static final long MAX_BYTES = 300L * 1024 * 1024;

    @PluginMethod
    public void download(PluginCall call) {
        final String startUrl = call.getString("url");
        final String transferId = call.getString("transferId");
        if (startUrl == null || startUrl.isEmpty()) { call.reject("No url"); return; }
        new Thread(() -> {
            HttpURLConnection conn = null;
            File out = null;
            try {
                String current = startUrl;
                int redirects = 0;
                while (true) {
                    URL u = new URL(current);
                    if (!"https".equalsIgnoreCase(u.getProtocol()) && !"http".equalsIgnoreCase(u.getProtocol()))
                        throw new IOException("Only web audio links are supported");
                    if (u.getUserInfo() != null) throw new IOException("Invalid audio URL");
                    conn = (HttpURLConnection) u.openConnection();
                    conn.setRequestProperty("Accept", "audio/*, application/octet-stream, */*");
                    conn.setRequestProperty("Accept-Encoding", "identity");
                    conn.setInstanceFollowRedirects(false); // follow manually so https->other-host redirects work
                    conn.setConnectTimeout(20000);
                    conn.setReadTimeout(60000);
                    conn.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android) YaredHymnTracker");
                    int code = conn.getResponseCode();
                    if (code >= 300 && code < 400) {
                        String loc = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (loc == null || ++redirects > 10) throw new IOException("Too many redirects");
                        current = new URL(u, loc).toString();
                        continue;
                    }
                    if (code != HttpURLConnection.HTTP_OK) throw new IOException("The site answered HTTP " + code);
                    break;
                }
                String type = conn.getContentType();
                long expected = conn.getContentLength();
                if (expected > MAX_BYTES) throw new IOException("File is too large");
                if (type != null && (type.startsWith("text/html") || type.contains("json")))
                    throw new IOException("This link opens a page. Check the audio link.");
                out = File.createTempFile("dl-", ".bin", getContext().getCacheDir());
                long total = 0, lastEvent = 0;
                try (InputStream in = new BufferedInputStream(conn.getInputStream());
                     OutputStream os = new FileOutputStream(out)) {
                    byte[] buf = new byte[65536];
                    int n;
                    while ((n = in.read(buf)) != -1) {
                        os.write(buf, 0, n);
                        total += n;
                        long now = android.os.SystemClock.elapsedRealtime();
                        if (transferId != null && (now - lastEvent >= 160 || total == expected)) {
                            lastEvent = now;
                            JSObject progress = new JSObject();
                            progress.put("transferId", transferId);
                            progress.put("loaded", total);
                            progress.put("total", Math.max(0L,expected));
                            notifyListeners("progress", progress);
                        }
                        if (total > MAX_BYTES) throw new IOException("File is too large");
                    }
                }
                if (total == 0 || (expected > 0 && total != expected))
                    throw new IOException("Incomplete audio. Retry the download.");
                JSObject ret = new JSObject();
                ret.put("path", out.getAbsolutePath());
                ret.put("mimeType", type == null ? "" : type);
                ret.put("size", total);
                call.resolve(ret);
            } catch (Exception e) {
                if (out != null) out.delete();
                call.reject(e.getMessage() == null ? "Download failed" : e.getMessage());
            } finally {
                if (conn != null) conn.disconnect();
            }
        }).start();
    }

    /** Deletes a file this plugin put in the cache folder once JS has read it. */
    @PluginMethod
    public void remove(PluginCall call) {
        String p = call.getString("path");
        if (p != null) {
            File file = new File(p);
            if (getContext().getCacheDir().equals(file.getParentFile()) &&
                file.getName().startsWith("dl-") && file.getName().endsWith(".bin")) file.delete();
        }
        call.resolve();
    }
}
