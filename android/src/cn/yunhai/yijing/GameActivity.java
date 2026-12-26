package cn.yunhai.yijing;

import android.app.Activity;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ImageView;
import android.widget.TextView;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;

public final class GameActivity extends Activity {
    // Stable local origin keeps Web Storage independent of package upgrades.
    private static final String ORIGIN = "https://appassets.androidplatform.net/";
    private static final String GAME = ORIGIN + "index.html";
    private FrameLayout host;
    private WebView view;
    private LinearLayout loading;
    private boolean ready;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        host = new FrameLayout(this);
        host.setBackgroundColor(Color.rgb(6,25,30));
        setContentView(host);
        if (Build.VERSION.SDK_INT >= 30) {
            host.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets safe = insets.getInsets(
                    WindowInsets.Type.displayCutout() | WindowInsets.Type.ime() | WindowInsets.Type.captionBar());
                v.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::gameBack);
        }
        startGame();
    }

    @SuppressWarnings("deprecation")
    private void immersive() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController bars = getWindow().getInsetsController();
            if (bars != null) {
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
                View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) immersive();
    }

    private void startGame() {
        host.removeAllViews();
        ready = false;
        immersive();
        loading = new LinearLayout(this);
        loading.setOrientation(LinearLayout.VERTICAL);
        loading.setGravity(android.view.Gravity.CENTER);
        loading.setBackgroundColor(Color.rgb(6,25,30));
        ImageView icon = new ImageView(this);
        icon.setImageDrawable(getApplicationInfo().loadIcon(getPackageManager()));
        int side = (int)(getResources().getDisplayMetrics().density * 82);
        loading.addView(icon, side, side);
        TextView title = new TextView(this);
        title.setText("云 海 弈 境");
        title.setTextColor(Color.rgb(246,218,161));
        title.setGravity(android.view.Gravity.CENTER);
        title.setTextSize(22);
        title.setPadding(0,side/5,0,side/10);
        loading.addView(title);
        TextView hint = new TextView(this);
        hint.setText("正在载入本地棋盘…");
        hint.setGravity(android.view.Gravity.CENTER);
        hint.setTextColor(Color.rgb(176,203,202));
        loading.addView(hint);
        host.addView(loading);
        host.post(this::loadGame);
    }

    private void loadGame() {
        if (isFinishing() || isDestroyed()) return;
        try {
            view = new WebView(this);
        } catch (RuntimeException e) {
            failed();
            return;
        }
        view.setBackgroundColor(Color.rgb(6,25,30));
        view.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = view.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setUserAgentString(settings.getUserAgentString() + " YunhaiAndroid/1");
        view.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest request) {
                return true;
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest request) {
                String url = request.getUrl().toString();
                // Restrict every navigation and resource to local, packaged files.
                if (url.startsWith(ORIGIN) && (!request.isForMainFrame() || GAME.equals(url))) {
                    String path = url.substring(ORIGIN.length());
                    String type = contentType(path);
                    if (type != null) {
                        try {
                            return new WebResourceResponse(type, isText(type) ? "UTF-8" : null, 200, "OK",
                                Collections.singletonMap("Cache-Control", "no-store"),
                                getAssets().open(path, AssetManager.ACCESS_STREAMING));
                        } catch (IOException ignored) { /* Return 404 below. */ }
                    }
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onPageFinished(WebView w, String url) {
                if (w != view) return;
                w.evaluateJavascript("typeof window.yunhaiBack==='function' && !!document.querySelector('#app > *')",
                    result -> {
                        if (w != view) return;
                        if (!"true".equals(result)) { failed(); return; }
                        reveal(w, 0);
                    });
            }
            @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail details) {
                if (w == view) failed();
                return true;
            }
        });
        host.addView(view, 0, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        view.loadUrl(GAME);
    }

    // Let WebView submit the backdrop, controls and decorative layers in
    // separate frames. Avoid a single long first render on slower graphics.
    private void reveal(WebView w, int step) {
        if (w != view) return;
        w.postVisualStateCallback(step, new WebView.VisualStateCallback() {
            @Override public void onComplete(long requestId) {
                if (w != view) return;
                if (step == 2) {
                    ready = true;
                    host.removeView(loading);
                    loading = null;
                    return;
                }
                String script = step == 0 ? "document.documentElement.dataset.boot='controls'"
                    : "delete document.documentElement.dataset.boot";
                w.postOnAnimation(() -> {
                    if (w == view) w.evaluateJavascript(script, result -> reveal(w, step + 1));
                });
            }
        });
    }

    private static boolean isText(String type) {
        return type.startsWith("text/") || "image/svg+xml".equals(type);
    }

    private static String contentType(String path) {
        if (path.equals("index.html")) return "text/html";
        if (path.equals("game.js")) return "text/javascript";
        if (path.matches("ui/[A-Za-z0-9_-]+[.]css")) return "text/css";
        if (!path.matches("assets/[A-Za-z0-9_-]+[.][a-z0-9]+")) return null;
        if (path.endsWith(".webp")) return "image/webp";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".woff2")) return "font/woff2";
        if (path.endsWith(".mp3")) return "audio/mpeg";
        return null;
    }

    private void discardView() {
        ready = false;
        WebView old = view;
        view = null;
        if (old != null) {
            host.removeView(old);
            old.destroy();
        }
    }

    private void failed() {
        discardView();
        host.removeAllViews();
        loading = null;
        LinearLayout pane = new LinearLayout(this);
        pane.setOrientation(LinearLayout.VERTICAL);
        pane.setGravity(android.view.Gravity.CENTER);
        pane.setPadding(36,36,36,36);
        TextView text = new TextView(this);
        text.setText("未能加载云海弈境。请重试，若仍无法进入，请更新 Android 系统 WebView 后再打开游戏。");
        text.setTextColor(Color.WHITE);
        text.setGravity(android.view.Gravity.CENTER);
        text.setTextSize(17);
        pane.addView(text);
        Button retry = new Button(this);
        retry.setText("重新载入");
        retry.setOnClickListener(v -> startGame());
        pane.addView(retry);
        host.addView(pane);
    }

    private void gameBack() {
        final WebView current = view;
        if (current == null || !ready) { finish(); return; }
        current.evaluateJavascript("window.yunhaiBack()", value -> {
            if (current == view && !"true".equals(value)) moveTaskToBack(true);
        });
    }

    @Override @SuppressWarnings("deprecation") public void onBackPressed() {
        gameBack();
    }

    @Override protected void onPause() {
        if (view != null) {
            view.evaluateJavascript("window.dispatchEvent(new Event('yunhaihide'))",null);
            view.onPause();
        }
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        if (view != null) {
            view.onResume();
            view.evaluateJavascript("window.dispatchEvent(new Event('yunhaishow'))",null);
        }
    }

    @Override protected void onDestroy() {
        discardView();
        super.onDestroy();
    }
}
