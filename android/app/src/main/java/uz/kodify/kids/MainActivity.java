package uz.kodify.kids;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/* Kodify Kids for Android: the website (https://kodify-kids.vercel.app) in a full-screen app window.
   Games, updates and the account all come from the site, so the app updates itself. */
public class MainActivity extends Activity {
    static final String HOST = "kodify-kids.vercel.app";
    static final String START = "https://" + HOST + "/app.html?src=android";
    WebView web;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        Window w = getWindow();
        w.setStatusBarColor(Color.parseColor("#5A2DFF"));
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#F6F4FF"));
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setTextZoom(100);
        s.setCacheMode(isOnline() ? WebSettings.LOAD_DEFAULT : WebSettings.LOAD_CACHE_ELSE_NETWORK);
        s.setUserAgentString(s.getUserAgentString() + " KodifyKidsApp/" + BuildConfigVersion());

        CookieManager cm = CookieManager.getInstance();
        cm.setAcceptCookie(true);
        cm.setAcceptThirdPartyCookies(web, true);

        web.setWebViewClient(new WebViewClient() {
            boolean route(Uri u) {
                if ("https".equals(u.getScheme()) && HOST.equals(u.getHost())) return false;
                openOutside(u);
                return true;
            }
            @SuppressLint("NewApi") @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return route(r.getUrl()); }
            @SuppressWarnings("deprecation") @Override  // Android 5-6
            public boolean shouldOverrideUrlLoading(WebView v, String url) { return route(Uri.parse(url)); }
            @SuppressLint("NewApi") @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) v.loadDataWithBaseURL(null, OFFLINE, "text/html", "utf-8", null);
            }
            @SuppressWarnings("deprecation") @Override  // Android 5 (6+ uses the method above)
            public void onReceivedError(WebView v, int code, String desc, String url) {
                if (android.os.Build.VERSION.SDK_INT < 23) v.loadDataWithBaseURL(null, OFFLINE, "text/html", "utf-8", null);
            }
            @Override
            public void onPageFinished(WebView v, String url) { CookieManager.getInstance().flush(); }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest req) { req.deny(); }
        });

        Intent in = getIntent();
        Uri data = in != null ? in.getData() : null;
        if (saved != null) web.restoreState(saved);
        else web.loadUrl(data != null && HOST.equals(data.getHost()) ? data.toString() : START);
    }

    static String BuildConfigVersion() { return "1"; }

    boolean isOnline() {
        ConnectivityManager c = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
        NetworkInfo n = c != null ? c.getActiveNetworkInfo() : null;
        return n != null && n.isConnected();
    }

    void openOutside(Uri u) {
        try {
            Intent i = "intent".equals(u.getScheme()) ? Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME) : new Intent(Intent.ACTION_VIEW, u);
            i.addCategory(Intent.CATEGORY_BROWSABLE);
            i.setComponent(null);
            i.setSelector(null);
            startActivity(i);
        } catch (Exception e) { /* nothing can open it */ }
    }

    @Override
    protected void onNewIntent(Intent in) {
        super.onNewIntent(in);
        Uri d = in.getData();
        if (d != null && HOST.equals(d.getHost())) web.loadUrl(d.toString());
    }

    @Override
    protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    @Override
    protected void onPause() { super.onPause(); web.onPause(); CookieManager.getInstance().flush(); }

    @Override
    protected void onResume() { super.onResume(); web.onResume(); }

    static final String OFFLINE = "<!doctype html><html><head><meta name=viewport content='width=device-width,initial-scale=1'>"
        + "<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#5A2DFF;color:#fff;font-family:sans-serif;text-align:center;padding:24px;box-sizing:border-box}"
        + "button{margin-top:20px;border:0;border-radius:16px;background:#FF6A1A;color:#fff;font-size:20px;font-weight:800;padding:14px 26px}</style></head>"
        + "<body><div><div style='font-size:64px'>&#128225;</div><h2>Internet yo'q</h2><p>Internetga ulaning va qayta urinib ko'ring.</p>"
        + "<button onclick=\"location.href='" + START + "'\">Qayta urinish</button></div></body></html>";
}
