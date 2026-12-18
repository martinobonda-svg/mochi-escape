package com.mochiescape.puzzle;

import android.webkit.JavascriptInterface;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.security.KeyStore;
import java.security.MessageDigest;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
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

    private static final String KEY = "player-session-v1";

    private SharedPreferences sessionStore() {
        return game.getContext().getSharedPreferences(KEY, 0);
    }

    private SecretKey sessionKey(boolean create) throws Exception {
        KeyStore keys = KeyStore.getInstance("AndroidKeyStore");
        keys.load(null);
        SecretKey existing = (SecretKey) keys.getKey(KEY, null);
        if (existing != null || !create) return existing;
        KeyGenerator generator = KeyGenerator.getInstance("AES", "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(KEY,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE).build());
        return generator.generateKey();
    }

    private String handle(String token) throws Exception {
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
        return "device." + Base64.encodeToString(digest, Base64.NO_WRAP | Base64.NO_PADDING | Base64.URL_SAFE);
    }

    private synchronized void remember(String token) throws Exception {
        Cipher seal = Cipher.getInstance("AES/GCM/NoPadding");
        seal.init(Cipher.ENCRYPT_MODE, sessionKey(true));
        seal.updateAAD(origin.toExternalForm().getBytes(StandardCharsets.UTF_8));
        byte[] encrypted = seal.doFinal(token.getBytes(StandardCharsets.UTF_8));
        if (!sessionStore().edit().putString("iv", Base64.encodeToString(seal.getIV(), Base64.NO_WRAP))
                .putString("token", Base64.encodeToString(encrypted, Base64.NO_WRAP)).commit())
            throw new java.io.IOException("Session storage");
    }

    private synchronized String remembered() {
        SharedPreferences store = sessionStore();
        String encrypted = store.getString("token", null);
        if (encrypted == null) return "";
        try {
            Cipher unseal = Cipher.getInstance("AES/GCM/NoPadding");
            unseal.init(Cipher.DECRYPT_MODE, sessionKey(false), new GCMParameterSpec(128,
                    Base64.decode(store.getString("iv", ""), Base64.DEFAULT)));
            unseal.updateAAD(origin.toExternalForm().getBytes(StandardCharsets.UTF_8));
            return new String(unseal.doFinal(Base64.decode(encrypted, Base64.DEFAULT)), StandardCharsets.UTF_8);
        } catch (Exception unavailable) {
            return "";
        }
    }

    @JavascriptInterface
    public String sessionHandle() {
        try {
            String token = remembered();
            return token.isEmpty() ? "" : handle(token);
        } catch (Exception unavailable) {
            return "";
        }
    }

    @JavascriptInterface
    public void request(int id, String path, String method, String token, String body) {
        if (!path.matches("/(register|login|logout|recover|account/(delete|password|code)|store/mochi|progress/mochi|friends/mochi(/(invite|accept|remove|search))?|lives/mochi(/(spend|give))?)")
                || !method.matches("GET|POST|PUT") || !token.matches("((device[.])?[A-Za-z0-9_-]{43})?") || body.length() > 65536) {
            respond(id, 400, "{}");
            return;
        }
        worker.execute(() -> {
            HttpsURLConnection connection = null;
            try {
                String bearer = token;
                if (token.startsWith("device.")) {
                    bearer = remembered();
                    if (bearer.isEmpty() || !handle(bearer).equals(token)) {
                        respond(id, 401, "{}");
                        return;
                    }
                }
                String api = origin.getHost().endsWith(".supabase.co") ? "/functions/v1/player-api" : "/player-api";
                connection = (HttpsURLConnection) new URL(origin, api + path).openConnection();
                connection.setInstanceFollowRedirects(false);
                connection.setConnectTimeout(8000);
                connection.setReadTimeout(10000);
                connection.setUseCaches(false);
                connection.setRequestMethod(method);
                if (!token.isEmpty()) connection.setRequestProperty("Authorization", "Bearer " + bearer);
                if (!method.equals("GET")) {
                    connection.setDoOutput(true);
                    connection.setRequestProperty("Content-Type", "application/json");
                    try (OutputStream out = connection.getOutputStream()) {
                        out.write(body.getBytes(StandardCharsets.UTF_8));
                    }
                }
                int status = connection.getResponseCode();
                String payload = "{}";
                boolean ok = status >= 200 && status < 300;
                InputStream responseStream = ok ? connection.getInputStream() :
                        (path.equals("/lives/mochi/give") ? connection.getErrorStream() : null);
                if (responseStream != null) {
                    try (InputStream in = responseStream; ByteArrayOutputStream buffer = new ByteArrayOutputStream()) {
                        byte[] chunk = new byte[4096];
                        int n;
                        while ((n = in.read(chunk)) != -1) {
                            if (buffer.size() + n > 131072) throw new java.io.IOException();
                            buffer.write(chunk, 0, n);
                        }
                        payload = buffer.toString("UTF-8");
                    }
                }
                if (ok && (path.equals("/login") || path.equals("/register"))) {
                    JSONObject account = new JSONObject(payload);
                    String fresh = account.getString("token");
                    if (!fresh.matches("[A-Za-z0-9_-]{43}")) throw new java.io.IOException("Session response");
                    remember(fresh);
                    account.put("token", handle(fresh));
                    payload = account.toString();
                } else if (token.startsWith("device.") && (status == 401 ||
                        (ok && (path.equals("/logout") || path.equals("/account/delete"))))) {
                    sessionStore().edit().clear().commit();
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
