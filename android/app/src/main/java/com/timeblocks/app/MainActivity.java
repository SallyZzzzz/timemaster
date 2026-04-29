package com.timeblocks.app;

import android.content.Intent;
import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private NativeSpeechPlugin speechPlugin;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(NativeSpeechPlugin.class);
        super.onCreate(savedInstanceState);
        speechPlugin = (NativeSpeechPlugin) getBridge()
            .getPlugin("NativeSpeech").getInstance();
    }

    @Override
    public void onRequestPermissionsResult(int requestCode,
            String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == NativeSpeechPlugin.MIC_PERM_REQUEST_CODE
                && speechPlugin != null) {
            speechPlugin.handlePermissionResult(grantResults);
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == NativeSpeechPlugin.SPEECH_REQUEST_CODE
                && speechPlugin != null) {
            speechPlugin.handleActivityResult(resultCode, data);
        }
    }
}