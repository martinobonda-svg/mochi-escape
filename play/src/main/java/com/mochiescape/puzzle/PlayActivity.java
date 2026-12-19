package com.mochiescape.puzzle;

import android.webkit.JavascriptInterface;
import com.android.billingclient.api.*;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.*;

public final class PlayActivity extends MainActivity {
    private android.widget.ImageView launchCover;

    @Override public void onCreate(android.os.Bundle state) {
        super.onCreate(state);
        if (android.os.Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::onBackPressed);
        }
        android.widget.FrameLayout root = findViewById(android.R.id.content);
        android.widget.ImageView panorama = new android.widget.ImageView(this);
        panorama.setScaleType(android.widget.ImageView.ScaleType.CENTER_CROP);
        panorama.setImageResource(R.drawable.mochi_launch_panorama);
        panorama.setImportantForAccessibility(android.view.View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        launchCover = panorama;
        root.addView(panorama, new android.widget.FrameLayout.LayoutParams(-1, -1));
        root.setAlpha(0f);
        root.animate().alpha(1f).setDuration(950).start();
    }

    private BillingClient billing;
    private final Map<String,ProductDetails> offers = new HashMap<>();
    private boolean connecting;
    private long catalogRevision;
    private long purchaseQueryRevision;

    private void event(String name, Object data) {
        game.post(() -> {
            if (!isDestroyed()) game.evaluateJavascript("window.dispatchEvent(new CustomEvent(" +
                JSONObject.quote(name) + ",{detail:" + data + "}))", null);
        });
    }

    private void reportPurchaseResult(int code) {
        event("play-result", code);
        if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            runOnUiThread(() -> { if (billing != null && billing.isReady()) refreshPurchases(); });
        }
    }

    private void purchases(BillingResult result, List<Purchase> list) {
        if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) {
            reportPurchaseResult(result.getResponseCode());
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

    private void clearCatalog() {
        catalogRevision++;
        purchaseQueryRevision++;
        offers.clear();
        event("play-catalog", new JSONArray());
    }

    private static ProductDetails.OneTimePurchaseOfferDetails costumeOffer(ProductDetails product) {
        List<ProductDetails.OneTimePurchaseOfferDetails> list = product.getOneTimePurchaseOfferDetailsList();
        if (list == null || list.isEmpty()) list = Collections.singletonList(product.getOneTimePurchaseOfferDetails());
        ProductDetails.OneTimePurchaseOfferDetails best = null;
        long now = System.currentTimeMillis();
        for (ProductDetails.OneTimePurchaseOfferDetails offer : list) {
            if (offer == null || offer.getRentalDetails() != null || offer.getPreorderDetails() != null) continue;
            ProductDetails.OneTimePurchaseOfferDetails.ValidTimeWindow window = offer.getValidTimeWindow();
            if (window != null && ((window.getStartTimeMillis() != null && now < window.getStartTimeMillis()) ||
                    (window.getEndTimeMillis() != null && now >= window.getEndTimeMillis()))) continue;
            if (best == null || offer.getPriceAmountMicros() < best.getPriceAmountMicros()) best = offer;
        }
        return best;
    }

    private void loadStore() {
        final long revision = ++catalogRevision;
        List<QueryProductDetailsParams.Product> products = new ArrayList<>();
        for (String id : Arrays.asList("honey","moon")) {
            products.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id)
                .setProductType(BillingClient.ProductType.INAPP).build());
        }
        billing.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(products).build(),
            (result, details) -> runOnUiThread(() -> {
                if (revision != catalogRevision || billing == null || !billing.isReady()) return;
                offers.clear();
                JSONArray prices = new JSONArray();
                if (result.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    for (ProductDetails product : details.getProductDetailsList()) {
                        ProductDetails.OneTimePurchaseOfferDetails offer = costumeOffer(product);
                        if (offer == null) continue;
                        offers.put(product.getProductId(), product);
                        prices.put(new JSONArray().put(product.getProductId()).put(offer.getFormattedPrice()).put(Objects.toString(offer.getOfferToken(), "")));
                    }
                }
                event("play-catalog", prices);
            }));
        refreshPurchases();
    }

    private void refreshPurchases() {
        final long revision = ++purchaseQueryRevision;
        billing.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),
            (result, list) -> runOnUiThread(() -> {
                if (billing == null || !billing.isReady() || revision != purchaseQueryRevision) return;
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
                    purchases(result, list);
                }
            }));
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
                    else clearCatalog();
                });
            }
            public void onBillingServiceDisconnected() {
                runOnUiThread(() -> {
                    connecting = false;
                    clearCatalog();
                });
            }
        });
    }

    private long requestedLifeTime;
    private static final int LIFE_PERMISSION = 317;

    private void updateReminder(long due) {
        if (!LifeReminder.schedule(this, due) && due > System.currentTimeMillis())
            android.widget.Toast.makeText(this, "Per ricevere il promemoria, attiva le notifiche di Mochi nelle impostazioni.", android.widget.Toast.LENGTH_LONG).show();
        event("mochi-reminder", 0);
    }

    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code, permissions, results);
        if (code != LIFE_PERMISSION) return;
        long due = requestedLifeTime;
        requestedLifeTime = 0;
        if (due > 0) updateReminder(due);
    }

    @Override protected void configureShop() {
        game.addJavascriptInterface(new Object() {
            @JavascriptInterface public long scheduled() { return LifeReminder.scheduled(PlayActivity.this); }
            @JavascriptInterface public void cancel() {
                runOnUiThread(() -> {
                    requestedLifeTime = 0;
                    LifeReminder.cancel(PlayActivity.this);
                    event("mochi-reminder", 0);
                });
            }
            @JavascriptInterface public void remind(long due) {
                runOnUiThread(() -> {
                    long now = System.currentTimeMillis();
                    if (due <= now || due > now + 86400000L) return;
                    if (android.os.Build.VERSION.SDK_INT >= 33 && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                        requestedLifeTime = due;
                        requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, LIFE_PERMISSION);
                    } else updateReminder(due);
                });
            }
        }, "MochiLifeReminder");
        game.addJavascriptInterface(new Object() {
            @JavascriptInterface public void forestReady() {
                runOnUiThread(() -> game.postVisualStateCallback(1L, new android.webkit.WebView.VisualStateCallback() {
                    @Override public void onComplete(long id) {
                        if (launchCover == null) return;
                        ((android.view.ViewGroup) launchCover.getParent()).removeView(launchCover);
                        launchCover = null;
                    }
                }));
            }
        }, "MochiEntrance");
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
            @JavascriptInterface public void buy(String id,String account,String shownPrice,String shownToken) {
                runOnUiThread(() -> {
                    ProductDetails product = offers.get(id);
                    ProductDetails.OneTimePurchaseOfferDetails selected = product == null ? null : costumeOffer(product);
                    if (billing == null || !billing.isReady() || selected == null || account == null || !account.matches("[a-f0-9]{64}") ||
                        !selected.getFormattedPrice().equals(shownPrice) || !Objects.toString(selected.getOfferToken(), "").equals(shownToken)) {
                        event("play-result", BillingClient.BillingResponseCode.ITEM_UNAVAILABLE);
                        return;
                    }
                    BillingFlowParams.ProductDetailsParams.Builder item = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(product);
                    String offer = selected.getOfferToken();
                    if (offer != null && !offer.isEmpty()) item.setOfferToken(offer);
                    BillingResult result = billing.launchBillingFlow(PlayActivity.this, BillingFlowParams.newBuilder()
                        .setObfuscatedAccountId(account).setProductDetailsParamsList(Collections.singletonList(item.build())).build());
                    if (result.getResponseCode() != BillingClient.BillingResponseCode.OK) reportPurchaseResult(result.getResponseCode());
                });
            }
        }, "MochiPlay");
        refresh();
    }

    @Override protected void onResume() { super.onResume(); refresh(); }
    @Override protected void onDestroy() {
        if (billing != null) { billing.endConnection(); billing = null; }
        super.onDestroy();
    }
}
