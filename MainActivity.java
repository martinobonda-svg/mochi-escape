package com.mochiescape.puzzle;
import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.view.View;
public class MainActivity extends Activity {
  WebView game;
  PlayerTransport players;
  @Override protected void onDestroy(){if(players!=null)players.close();super.onDestroy();}
  @Override public void onCreate(Bundle state) {
    super.onCreate(state);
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
    setContentView(game);
    getWindow().getDecorView().setSystemUiVisibility(5894);
    try(java.io.BufferedReader reader=new java.io.BufferedReader(new java.io.InputStreamReader(getAssets().open("player-origin.txt")))){
      String value=reader.readLine();
      if(value!=null && value.matches("https://[a-zA-Z0-9.-]+(:[0-9]+)?")){
        players=new PlayerTransport(game,new java.net.URL(value));
        game.addJavascriptInterface(players,"MochiPlayers");
      }
    }catch(java.io.IOException ignored){}
    configureShop();
    game.loadUrl(page);
  }
  protected void configureShop() {}
  @Override public void onBackPressed(){
      game.evaluateJavascript("typeof handleBack === 'function' && handleBack()", value -> {
        if (!"true".equals(value)) finish();
      });
    }
    @Override protected void onPause(){super.onPause();if(game!=null){game.onPause();game.pauseTimers();}}
  @Override protected void onResume(){super.onResume();if(game!=null){game.onResume();game.resumeTimers();}}
}
