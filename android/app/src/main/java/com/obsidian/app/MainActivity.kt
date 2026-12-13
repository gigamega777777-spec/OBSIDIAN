package com.obsidian.app
import android.app.Activity
import android.os.Bundle
import android.webkit.WebView
import android.webkit.WebViewClient

class MainActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val wv = WebView(this)
        wv.webViewClient = WebViewClient()
        wv.settings.javaScriptEnabled = true
        wv.loadUrl("file:///android_asset/www/index.html")
        setContentView(wv)
    }
}
