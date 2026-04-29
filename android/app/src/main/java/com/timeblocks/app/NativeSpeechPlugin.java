package com.timeblocks.app;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.speech.RecognizerIntent;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;

@CapacitorPlugin(name = "NativeSpeech")
public class NativeSpeechPlugin extends Plugin {

    static final int SPEECH_REQUEST_CODE = 7788;
    static final int MIC_PERM_REQUEST_CODE = 7789;
    private PluginCall pendingCall;

    @PluginMethod
    public void start(PluginCall call) {
        pendingCall = call;
        call.setKeepAlive(true);
        // 直接启动 Intent，不做权限预检查
        // ACTION_RECOGNIZE_SPEECH 会由系统自行处理权限
        // 避免国产 ROM 上 checkSelfPermission 误判的问题
        launchSpeechIntent();
    }

    // 保留接口兼容，不再使用
    void handlePermissionResult(int[] grantResults) {}

    private void launchSpeechIntent() {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,
            RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "zh-CN");
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "zh-CN");
        intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "说出事件，如：明天下午三点开会");

        // 检查设备是否有可处理语音输入的 Activity
        if (getContext().getPackageManager().resolveActivity(intent,
                android.content.pm.PackageManager.MATCH_DEFAULT_ONLY) == null) {
            if (pendingCall != null) {
                pendingCall.reject("no-recognizer");
                pendingCall = null;
            }
            return;
        }

        try {
            getActivity().startActivityForResult(intent, SPEECH_REQUEST_CODE);
        } catch (android.content.ActivityNotFoundException e) {
            if (pendingCall != null) {
                pendingCall.reject("no-recognizer");
                pendingCall = null;
            }
        }
    }

    // MainActivity 回调此方法
    void handleActivityResult(int resultCode, Intent data) {
        if (pendingCall == null) return;
        if (resultCode == Activity.RESULT_OK && data != null) {
            ArrayList<String> matches = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (matches != null && !matches.isEmpty()) {
                JSObject ret = new JSObject();
                ret.put("text", matches.get(0));
                pendingCall.resolve(ret);
            } else {
                pendingCall.reject("no-speech");
            }
        } else if (resultCode == Activity.RESULT_CANCELED) {
            pendingCall.reject("cancelled");
        } else {
            pendingCall.reject("no-speech");
        }
        pendingCall = null;
    }

    @PluginMethod
    public void stop(PluginCall call) { call.resolve(); }

    @PluginMethod
    public void cancel(PluginCall call) {
        if (pendingCall != null) {
            pendingCall.reject("cancelled");
            pendingCall = null;
        }
        call.resolve();
    }
}