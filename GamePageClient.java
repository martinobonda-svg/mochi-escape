package com.mochiescape.puzzle;

import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Keep the game on its packaged page while allowing it to reload saved state. */
public final class GamePageClient extends WebViewClient {
    private final String page;

    public GamePageClient(String page) {
        this.page = page;
    }

    @Override
    public boolean shouldOverrideUrlLoading(WebView view, String url) {
        return !page.equals(url);
    }

    @Override
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        return !request.isForMainFrame() || !page.equals(request.getUrl().toString());
    }
}
