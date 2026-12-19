package com.mochiescape.puzzle;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.view.View;
public class MainActivity extends Activity {
  WebView game;
  PlayerTransport players;
  private android.widget.FrameLayout gameLayer;
  private boolean firstDraw, resumed;
  private final Runnable startGame = () -> {
    if (!resumed || !firstDraw || game != null || isFinishing() || isDestroyed()) return;
    createGame();
  };
  @Override protected void onDestroy(){if(players!=null)players.close();super.onDestroy();}
  @Override public void onCreate(Bundle state) {
    super.onCreate(state);
    gameLayer = new android.widget.FrameLayout(this);
    setContentView(gameLayer);
    getWindow().getDecorView().setSystemUiVisibility(5894);
    // Let Android draw the launch window before loading the WebView provider.
    // PlayActivity adds its panorama above this layer until forestReady().
    gameLayer.getViewTreeObserver().addOnDrawListener(new android.view.ViewTreeObserver.OnDrawListener() {
      @Override public void onDraw() {
        if (firstDraw) return;
        firstDraw = true;
        gameLayer.post(() -> {
          android.view.ViewTreeObserver observer = gameLayer.getViewTreeObserver();
          if (observer.isAlive()) observer.removeOnDrawListener(this);
          startGame.run();
        });
      }
    });
  }
  private void createGame() {
    game = new WebView(this);
    game.setBackgroundColor(android.graphics.Color.TRANSPARENT);
    game.setWebChromeClient(new android.webkit.WebChromeClient(){
      private boolean dialog(String message, android.webkit.JsResult result, boolean confirm){
        if(isFinishing() || isDestroyed()){result.cancel();return true;}
        android.app.AlertDialog.Builder box=new android.app.AlertDialog.Builder(MainActivity.this)
          .setTitle("Mochi Escape").setMessage(message)
          .setPositiveButton(confirm?"Conferma":"Ho capito",(d,which)->result.confirm())
          .setOnCancelListener(d->result.cancel());
        if(confirm)box.setNegativeButton("Annulla",(d,which)->result.cancel());
        box.show();
        return true;
      }
      @Override public boolean onJsAlert(WebView view,String url,String message,android.webkit.JsResult result){
        return dialog(message,result,false);
      }
      @Override public boolean onJsConfirm(WebView view,String url,String message,android.webkit.JsResult result){
        return dialog(message,result,true);
      }
    });
    final String page="file:///android_asset/index.html";
    game.setWebViewClient(new GamePageClient(page));
    game.addJavascriptInterface(new JourneyStore(this),"MochiJourney");
    game.addJavascriptInterface(new Object(){ @android.webkit.JavascriptInterface public void pulse(boolean strong){runOnUiThread(()->game.performHapticFeedback(strong?android.view.HapticFeedbackConstants.LONG_PRESS:android.view.HapticFeedbackConstants.VIRTUAL_KEY));} },"PipTouch");
    game.getSettings().setJavaScriptEnabled(true);
    game.getSettings().setDomStorageEnabled(true);
    game.getSettings().setAllowFileAccess(true);
    game.getSettings().setAllowContentAccess(false);
    game.getSettings().setMediaPlaybackRequiresUserGesture(false);
    gameLayer.addView(game, new android.widget.FrameLayout.LayoutParams(-1,-1));
    try(java.io.BufferedReader reader=new java.io.BufferedReader(new java.io.InputStreamReader(getAssets().open("player-origin.txt")))){
      String value=reader.readLine();
      if(value!=null && value.matches("https://[a-zA-Z0-9.-]+(:[0-9]+)?")){
        players=new PlayerTransport(game,new java.net.URL(value));
        game.addJavascriptInterface(players,"MochiPlayers");
      }
    }catch(java.io.IOException ignored){}
    configureShop();
    game.resumeTimers();
    game.loadUrl(page);
  }
  protected void configureShop() {}
  @Override public void onBackPressed(){
      if(game==null){finish();return;}
      game.evaluateJavascript("typeof handleBack === 'function' && handleBack()", value -> {
        if (!"true".equals(value)) finish();
      });
    }
  @Override protected void onPause(){
    resumed=false;
    gameLayer.removeCallbacks(startGame);
    if(game!=null){game.onPause();game.pauseTimers();}
    super.onPause();
  }
  @Override protected void onResume(){
    super.onResume();
    resumed=true;
    if(game!=null){game.onResume();game.resumeTimers();}
    else if(firstDraw)gameLayer.post(startGame);
  }
}
