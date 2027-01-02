package com.aarambhinteractive.deshlok.preview;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.*;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.Locale;

/** The APK serves only bundled game assets at the game's own HTTPS origin.
 *  Room requests use the same server and guest-seat protocol as desktop. */
public final class GameActivity extends Activity {
    static final String HOST = "dropline-copper-bay.parth-radadi-9362.chatgpt.site";
    static final String HOME = "https://" + HOST + "/";
    private WebView game;
    private boolean finishedLoading;
    private boolean recovered;
    private long lastBack;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp=getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode=WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        if (Build.VERSION.SDK_INT >= 33) registerBack();
        openGame();
    }

    @android.annotation.TargetApi(33)
    private void registerBack() {
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
            android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
    }

    @SuppressWarnings("deprecation")
    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController bars=getWindow().getInsetsController();
            if (bars==null) return;
            bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            bars.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    @SuppressWarnings("SetJavaScriptEnabled")
    private void openGame() {
        finishedLoading=false;
        game=new WebView(this);
        game.setBackgroundColor(0xff071722);
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s=game.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        game.setWebChromeClient(new WebChromeClient());
        game.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri u=req.getUrl();
                // Direct rooms use the bundled PeerJS client's signaling host.
                if (!req.isForMainFrame() && secureHost(u,"0.peerjs.com")) return null;
                if (!ourOrigin(u)) return blocked();
                String path=u.getPath();
                if ("/api/room".equals(path)&&"POST".equals(req.getMethod())&&!req.isForMainFrame()) return null;
                if (!"GET".equals(req.getMethod())||path==null||!path.matches("/[A-Za-z0-9._/-]*")
                        ||path.contains("..")||path.contains("//")) return blocked();
                String file="/".equals(path)?"index.html":path.substring(1);
                if(req.isForMainFrame()&&!"index.html".equals(file)) return blocked();
                try {
                    String mime=type(file);
                    String charset=mime.startsWith("text/")||mime.endsWith("json")?"UTF-8":null;
                    return new WebResourceResponse(mime,charset,200,"OK",
                        Collections.singletonMap("Cache-Control","no-store"),getAssets().open("game/"+file));
                } catch(IOException missing) { return blocked(); }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest req) {
                Uri u=req.getUrl();
                if(ourOrigin(u)&&"/".equals(u.getPath())) return false;
                if(req.hasGesture()&&"https".equals(u.getScheme())&&
                   ("www.openstreetmap.org".equals(u.getHost()) || ourOrigin(u))) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW,u)); }
                    catch(android.content.ActivityNotFoundException ignored) {}
                }
                return true;
            }
            @Override public void onPageFinished(WebView v,String url) {
                finishedLoading=true;
                immersive();
            }
            @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail) {
                if (view!=game) return true;
                ((android.view.ViewGroup)view.getParent()).removeView(view);
                view.destroy();game=null;
                if(recovered) finish(); else {recovered=true;openGame();}
                return true;
            }
        });
        setContentView(game);
        immersive();
        game.loadUrl(HOME);
    }

    private static boolean ourOrigin(Uri u) {
        return secureHost(u,HOST);
    }
    private static boolean secureHost(Uri u,String host) {
        return "https".equals(u.getScheme())&&host.equals(u.getHost())&&u.getUserInfo()==null
            &&(u.getPort()==-1||u.getPort()==443);
    }
    private static WebResourceResponse blocked(){
        return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),
            new ByteArrayInputStream(new byte[0]));
    }
    private static String type(String file){
        String key=file.substring(file.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);
        switch(key){
            case "html":return "text/html";
            case "js":return "text/javascript";
            case "css":return "text/css";
            case "json":return "application/json";
            case "webmanifest":return "application/manifest+json";
            case "woff":return "font/woff";
            case "svg":return "image/svg+xml";
            case "glb":return "model/gltf-binary";
            case "webp":return "image/webp";
            case "png":return "image/png";
            case "mp3":return "audio/mpeg";
            default:return "text/plain";
        }
    }
    private void back(){
        if(!finishedLoading||game==null){finish();return;}
        long now=android.os.SystemClock.elapsedRealtime();
        if(now-lastBack<250)return;
        lastBack=now;
        game.evaluateJavascript("typeof window.deshlokBack==='function' && window.deshlokBack()",
            value->{ if (!"true".equals(value)) finish(); });
    }
    @Override public void onBackPressed(){back();}
    @Override public void onWindowFocusChanged(boolean focused){
        super.onWindowFocusChanged(focused);
        if(focused) immersive();
    }
    @Override protected void onPause() {
        if(game!=null)game.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        if(game!=null)game.onResume();
    }
    @Override protected void onDestroy() {
        if(game!=null){
            ((android.view.ViewGroup)game.getParent()).removeView(game);
            game.destroy();game=null;
        }
        super.onDestroy();
    }
}
