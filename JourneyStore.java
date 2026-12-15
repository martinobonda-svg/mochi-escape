package com.mochiescape.puzzle;

import android.content.Context;
import android.util.AtomicFile;
import android.webkit.JavascriptInterface;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

public final class JourneyStore {
    private final File directory;

    public JourneyStore(Context context) {
        directory = context.getFilesDir();
    }

    private AtomicFile entry(String key) {
        if (!"radura-viaggio-1".equals(key) && !"mochi-attempt-24".equals(key)
                && !"mochi-cloud-sync-v1".equals(key) && !"mochi-guest-lives-v1".equals(key)
                && (key == null || !key.matches("mochi-losses-[a-f0-9]{64}"))) {
            throw new IllegalArgumentException("Archivio sconosciuto");
        }
        return new AtomicFile(new File(directory, key + ".json"));
    }

    @JavascriptInterface
    public synchronized String read(String key) throws IOException {
        try {
            return new String(entry(key).readFully(), StandardCharsets.UTF_8);
        } catch (java.io.FileNotFoundException missing) {
            return null;
        }
    }

    @JavascriptInterface
    public synchronized boolean write(String key, String value) {
        if (value == null || value.length() > 262144) return false;
        AtomicFile file = entry(key);
        FileOutputStream stream = null;
        try {
            stream = file.startWrite();
            stream.write(value.getBytes(StandardCharsets.UTF_8));
            stream.getFD().sync();
            file.finishWrite(stream);
            return true;
        } catch (IOException error) {
            if (stream != null) file.failWrite(stream);
            return false;
        }
    }
}
