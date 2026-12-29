package game.portvega.patrol;

import android.app.Activity;
import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.Log;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.TextView;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.*;
import org.json.JSONObject;

/** Игра целиком лежит внутри APK (assets/game) и открывается во весь экран. В сеть приложение не ходит. */
public class Main extends Activity {
  static final String HOST = "portvega.local", START = "https://" + HOST + "/index.html?" + Flavor.ID;
  static final Map<String, String> MIME = new HashMap<>();
  static { String[] m = {"html", "text/html", "js", "text/javascript", "css", "text/css", "json", "application/json", "glb", "model/gltf-binary", "mp3", "audio/mpeg", "webp", "image/webp"}; for (int i = 0; i < m.length; i += 2) MIME.put(m[i], m[i + 1]); }
  WebView web; int falls;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
    if (!Flavor.ID.equals("max")) { WindowManager.LayoutParams a = getWindow().getAttributes(); a.preferredRefreshRate = 60f; getWindow().setAttributes(a); }
    open();
  }

  void open() {
    web = new WebView(this); web.setBackgroundColor(0xff0b121b);
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100); s.setSupportZoom(false);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER); web.setVerticalScrollBarEnabled(false); web.setHorizontalScrollBarEnabled(false); web.setHapticFeedbackEnabled(false); web.setOnLongClickListener(v -> true);
    if (Build.VERSION.SDK_INT >= 26) web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false);
    web.addJavascriptInterface(new Bridge(), "PVApp");
    web.setWebChromeClient(new WebChromeClient() { @Override public boolean onConsoleMessage(ConsoleMessage m) { Log.i("PortVega", m.message() + " @" + m.sourceId() + ":" + m.lineNumber()); return true; } });
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        Uri u = r.getUrl(); String p = u.getPath() == null || u.getPath().equals("/") ? "/index.html" : u.getPath();
        Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-store");
        if ("data".equals(u.getScheme()) || "blob".equals(u.getScheme())) return null;
        if (HOST.equals(u.getHost()) && !p.contains("..")) try {
          String mime = MIME.get(p.substring(p.lastIndexOf('.') + 1)); if (mime == null) mime = "application/octet-stream";
          return new WebResourceResponse(mime, mime.startsWith("text") || mime.endsWith("json") ? "utf-8" : null, 200, "OK", h, getAssets().open("game" + p));
        } catch (IOException e) { Log.w("PortVega", "нет файла " + p); }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0]));
      }
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (HOST.equals(r.getUrl().getHost())) return false;
        if ("https".equals(r.getUrl().getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception e) { Log.w("PortVega", "нет браузера"); }
        return true;
      }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { if (v != web) return true; ((ViewGroup) v.getParent()).removeView(v); v.destroy(); web = null; if (++falls < 3) open(); else sorry(); return true; }
    });
    setContentView(web); web.loadUrl(START); immersive();
  }

  void sorry() { TextView t = new TextView(this); t.setText("Игра не смогла запуститься. Обнови «Android System WebView» и Chrome в Google Play и закрой лишние приложения."); t.setTextColor(0xffeef2f6); t.setTextSize(18); t.setGravity(17); t.setPadding(60, 60, 60, 60); t.setBackgroundColor(0xff0b121b); setContentView(t); }

  @SuppressWarnings("deprecation") void immersive() { getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION); }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) immersive(); }
  @Override protected void onPause() { super.onPause(); voxKill(); if (web != null) web.onPause(); }
  @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); immersive(); }
  @Override protected void onDestroy() { if (sr != null) sr.destroy(); sr = null; if (web != null) web.destroy(); super.onDestroy(); }
  @Override @SuppressWarnings("deprecation") public void onBackPressed() { if (web == null) { finish(); return; } web.evaluateJavascript("window.pvBack&&pvBack()", r -> { if (!"true".equals(r)) moveTaskToBack(true); }); }

  @Override protected void onActivityResult(int q, int code, Intent d) {
    super.onActivityResult(q, code, d); ArrayList<String> t = d == null ? null : d.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
    heard(code == RESULT_OK && t != null && !t.isEmpty() ? t.get(0) : "");
  }
  void heard(String t) { if (web != null) web.evaluateJavascript("window.pvHeard&&pvHeard(" + JSONObject.quote(t) + ")", null); }

  // приказы голосом: распознаёт сам телефон, без окна поверх игры и без платных сервисов
  SpeechRecognizer sr; boolean want;
  void vox(String t, int st, String err) { if (web != null) web.evaluateJavascript("window.pvVox&&pvVox(" + JSONObject.quote(t) + "," + st + "," + JSONObject.quote(err) + ")", null); }
  void voxGo() {
    if (!SpeechRecognizer.isRecognitionAvailable(this)) { vox("", 2, "none"); vox("", 3, ""); return; }
    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) { want = true; requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 9); return; }
    try {
      if (sr != null) { sr.destroy(); sr = null; }
      final SpeechRecognizer me = sr = SpeechRecognizer.createSpeechRecognizer(this);
      me.setRecognitionListener(new RecognitionListener() {
        String best(Bundle b) { ArrayList<String> l = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); return l == null || l.isEmpty() ? "" : l.get(0); }
        void end() { if (sr == me) { sr = null; vox("", 3, ""); } me.destroy(); }
        @Override public void onResults(Bundle b) { ArrayList<String> l = b == null ? null : b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION); if (sr == me) vox(l == null ? "" : android.text.TextUtils.join("\n", l), 1, ""); end(); }
        @Override public void onPartialResults(Bundle b) { String t = best(b); if (sr == me && !t.isEmpty()) vox(t, 0, ""); }
        @Override public void onError(int e) { if (sr == me) vox("", 2, e == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS ? "perm" : e == SpeechRecognizer.ERROR_NO_MATCH || e == SpeechRecognizer.ERROR_SPEECH_TIMEOUT ? "quiet" : "code" + e); end(); }
        @Override public void onReadyForSpeech(Bundle b) {} @Override public void onBeginningOfSpeech() {} @Override public void onRmsChanged(float v) {} @Override public void onBufferReceived(byte[] b) {} @Override public void onEndOfSpeech() {} @Override public void onEvent(int t, Bundle b) {}
      });
      me.startListening(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ru-RU").putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true).putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5).putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName()));
    } catch (Exception e) { sr = null; vox("", 2, "service"); vox("", 3, ""); }
  }
  void voxKill() { if (sr != null) { SpeechRecognizer r = sr; sr = null; r.destroy(); vox("", 3, ""); } }
  @Override public void onRequestPermissionsResult(int q, String[] p, int[] r) { super.onRequestPermissionsResult(q, p, r); immersive(); if (q != 9 || !want) return; want = false; if (r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED) { vox("", 3, ""); vox("", 2, "granted"); } else { vox("", 2, "perm"); vox("", 3, ""); } }

  class Bridge {
    @JavascriptInterface public boolean voxOk() { return SpeechRecognizer.isRecognitionAvailable(Main.this); }
    @JavascriptInterface public void voxStart(int cont) { runOnUiThread(() -> voxGo()); }
    @JavascriptInterface public void voxStop() { runOnUiThread(() -> { if (sr != null) try { sr.stopListening(); } catch (Exception e) { voxKill(); } }); }
    @JavascriptInterface public boolean canListen() { return new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).resolveActivity(getPackageManager()) != null; }
    @JavascriptInterface public void listen() { runOnUiThread(() -> { try { startActivityForResult(new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ru-RU").putExtra(RecognizerIntent.EXTRA_PROMPT, "Говори в рацию"), 7); } catch (Exception e) { heard(""); } }); }
  }
}
