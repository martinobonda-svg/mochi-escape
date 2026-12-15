package com.mochiescape.puzzle;

import android.webkit.JavascriptInterface;
import com.android.billingclient.api.*;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.*;

public final class PlayActivity extends MainActivity {
    @Override public void onCreate(android.os.Bundle state) {
        super.onCreate(state);
        // Keep the native panorama framed like the WebView's object-fit: cover.
        android.graphics.drawable.BitmapDrawable panorama =
            (android.graphics.drawable.BitmapDrawable) getDrawable(R.drawable.mochi_launch_panorama);
        android.graphics.Bitmap forest = panorama.getBitmap();
        getWindow().setBackgroundDrawable(new android.graphics.drawable.BitmapDrawable(getResources(), forest) {
            private final android.graphics.Rect crop = new android.graphics.Rect();

            @Override public void draw(android.graphics.Canvas canvas) {
                android.graphics.Rect area = getBounds();
                if (area.isEmpty()) return;
                float scale = Math.max((float) area.width() / forest.getWidth(),
                                       (float) area.height() / forest.getHeight());
                int width = Math.round(area.width() / scale);
                int height = Math.round(area.height() / scale);
                int left = (forest.getWidth() - width) / 2;
                int top = (forest.getHeight() - height) / 2;
                crop.set(left, top, left + width, top + height);
                canvas.drawBitmap(forest, crop, area, getPaint());
            }
        });
        if (android.os.Build.VERSION.SDK_INT >= 31) {
            getSplashScreen().setOnExitAnimationListener(view ->
                view.animate().alpha(0f).setDuration(380).withEndAction(view::remove).start());
        }
    }

    private BillingClient billing;
    private final Map<String,ProductDetails> offers = new HashMap<>();
    private boolean connecting;

    private void event(String name, Object data) {
        game.post(() -> {
            if (!isDestroyed()) game.evaluateJavascript("window.dispatchEvent(new CustomEvent(" +
                JSONObject.quote(name) + ",{detail:" + data + "}))", null);
        });
    }

    private void purchases(BillingResult result, List<Purchase> list) {
        if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
            event("play-result", result.getResponseCode());
            return;
        }
        if (list == null) return;
        for (Purchase purchase : list) {
            if (purchase.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
            AccountIdentifiers ids = purchase.getAccountIdentifiers();
            if (ids == null || ids.getObfuscatedAccountId() == null) continue;
            for (String id : purchase.getProducts()) {
                if (!id.equals("moon") && !id.equals("honey")) continue;
                event("play-receipt", new JSONArray().put(id).put(purchase.getPurchaseToken()).put(ids.getObfuscatedAccountId()));
            }
        }
    }

    private void loadStore() {
        List<QueryProductDetailsParams.Product> products = new ArrayList<>();
        for (String id : Arrays.asList("honey","moon")) {
            products.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id)
                .setProductType(BillingClient.ProductType.INAPP).build());
        }
        billing.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(products).build(),
            (result, details) -> runOnUiThread(() -> {
                offers.clear();
                JSONArray prices = new JSONArray();
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    for (ProductDetails product : details.getProductDetailsList()) {
                        ProductDetails.OneTimePurchaseOfferDetails offer = product.getOneTimePurchaseOfferDetails();
                        if (offer == null) continue;
                        offers.put(product.getProductId(), product);
                        prices.put(new JSONArray().put(product.getProductId()).put(offer.getFormattedPrice()));
                    }
                }
                event("play-catalog", prices);
            }));
        refreshPurchases();
    }

    private void refreshPurchases() {
        billing.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
            (result, list) -> {
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    JSONArray pending = new JSONArray();
                    for (Purchase purchase : list) {
                        if (purchase.getPurchaseState() != Purchase.PurchaseState.PENDING) continue;
                        AccountIdentifiers ids = purchase.getAccountIdentifiers();
                        if (ids == null || ids.getObfuscatedAccountId() == null) continue;
                        for (String id : purchase.getProducts()) {
                            if (id.equals("moon") || id.equals("honey"))
                                pending.put(new JSONArray().put(id).put(ids.getObfuscatedAccountId()));
                        }
                    }
                    event("play-pending-list", pending);
                }
                purchases(result, list);
            });
    }

    private void refresh() {
        if (billing == null || isDestroyed()) return;
        if (billing.isReady()) { loadStore(); return; }
        if (connecting) return;
        connecting = true;
        billing.startConnection(new BillingClientStateListener() {
            public void onBillingSetupFinished(BillingResult result) {
                runOnUiThread(() -> {
                    connecting = false;
                    if (billing != null && billing.isReady()) loadStore();
                    else event("play-catalog",new JSONArray());
                });
            }
            public void onBillingServiceDisconnected() { runOnUiThread(() -> connecting = false); }
        });
    }

    @Override protected void configureShop() {
        if (players == null) return;
        billing = BillingClient.newBuilder(this).setListener((result, list) -> {
            purchases(result, list);
            if (result.getResponseCode() == BillingClient.BillingResponseCode.OK)
                runOnUiThread(() -> { if (billing != null && billing.isReady()) refreshPurchases(); });
        })
            .enableAutoServiceReconnection()
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()).build();
        game.addJavascriptInterface(new Object() {
            @JavascriptInterface public void refreshCatalog() { runOnUiThread(() -> refresh()); }
            @JavascriptInterface public void buy(String id,String account,String shownPrice) {
                runOnUiThread(() -> {
                    ProductDetails product = offers.get(id);
                    if (billing == null || product == null || account == null || !account.matches("[a-f0-9]{64}") ||
                        !product.getOneTimePurchaseOfferDetails().getFormattedPrice().equals(shownPrice)) {
                        event("play-result", BillingClient.BillingResponseCode.ITEM_UNAVAILABLE);
                        return;
                    }
                    BillingFlowParams.ProductDetailsParams.Builder item = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(product);
                    String offer = product.getOneTimePurchaseOfferDetails().getOfferToken();
                    if (offer != null && !offer.isEmpty()) item.setOfferToken(offer);
                    BillingResult result = billing.launchBillingFlow(PlayActivity.this, BillingFlowParams.newBuilder()
                        .setObfuscatedAccountId(account).setProductDetailsParamsList(Collections.singletonList(item.build())).build());
                    if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) event("play-result",result.getResponseCode());
                });
            }
        }, "MochiPlay");
    }

    @Override protected void onResume() { super.onResume(); refresh(); }
    @Override protected void onDestroy() {
        if (billing != null) { billing.endConnection(); billing = null; }
        super.onDestroy();
    }
}
