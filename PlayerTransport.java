package com.mochiescape.puzzle;

import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import javax.net.ssl.HttpsURLConnection;
import org.json.JSONObject;

public final class PlayerTransport {
    private final WebView game;
    private final URL origin;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();

    public PlayerTransport(WebView game, URL origin) {
        this.game = game;
        this.origin = origin;
    }

    @JavascriptInterface
    public void request(int id, String path, String method, String token, String body) {
        if (!path.matches("/(register|login|logout|account/delete|store/mochi|progress/mochi|friends/mochi(/(invite|accept|remove|search))?|lives/mochi(/(spend|give))?)")
                || !method.matches("GET|POST|PUT") || !token.matches("([A-Za-z0-9_-]{43})?") || body.length() > 65536) {
            respond(id, 400, "{}");
            return;
        }
        worker.execute(() -> {
            HttpsURLConnection connection = null;
            try {
                connection = (HttpsURLConnection) new URL(origin, "/player-api" + path).openConnection();
                connection.setInstanceFollowRedirects(false);
                connection.setConnectTimeout(8000);
                connection.setReadTimeout(10000);
                connection.setUseCaches(false);
                connection.setRequestMethod(method);
                if (!token.isEmpty()) connection.setRequestProperty("Authorization", "Bearer " + token);
                if (!method.equals("GET")) {
                    connection.setDoOutput(true);
                    connection.setRequestProperty("Content-Type", "application/json");
                    try (OutputStream out = connection.getOutputStream()) {
                        out.write(body.getBytes(StandardCharsets.UTF_8));
                    }
                }
                int status = connection.getResponseCode();
                String payload = "{}";
                if (status >= 200 && status < 300) {
                    try (InputStream in = connection.getInputStream(); ByteArrayOutputStream buffer = new ByteArrayOutputStream()) {
                        byte[] chunk = new byte[4096];
                        int n;
                        while ((n = in.read(chunk)) != -1) {
                            if (buffer.size() + n > 131072) throw new java.io.IOException();
                            buffer.write(chunk, 0, n);
                        }
                        payload = buffer.toString("UTF-8");
                    }
                }
                respond(id, status, payload);
            } catch (Exception error) {
                respond(id, 503, "{}");
            } finally {
                if (connection != null) connection.disconnect();
            }
        });
    }

    private void respond(int id, int status, String body) {
        String script = "window.playerReply(" + id + "," + status + "," + JSONObject.quote(body) + ")";
        game.post(() -> game.evaluateJavascript(script, null));
    }
    public void close() { worker.shutdownNow(); }
}
