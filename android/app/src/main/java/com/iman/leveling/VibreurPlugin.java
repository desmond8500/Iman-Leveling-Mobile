package com.iman.leveling;

import android.content.Context;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;

import com.getcapacitor.JSArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import org.json.JSONException;

import java.util.List;

/**
 * Vibreur des compteurs (chapelet, invocations) et des leçons. Les vibrations sont annoncées comme
 * des alarmes : sinon Android les coupe avec le retour tactile ou l'économie d'énergie. L'utilisateur
 * garde la main avec le réglage « Vibrations » de l'application.
 */
@CapacitorPlugin(name = "Vibreur")
public class VibreurPlugin extends Plugin {

    private static final int MAX_STEPS = 20;
    private static final long MAX_MS = 1000;

    @PluginMethod
    public void vibrate(PluginCall call) {
        JSArray pattern = call.getArray("pattern");
        Vibrator vibrator = (Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
        if (pattern == null || vibrator == null || !vibrator.hasVibrator()) {
            call.resolve();
            return;
        }
        long[] timings;
        try {
            List<Object> list = pattern.toList();
            int n = Math.min(list.size(), MAX_STEPS);
            // Android attend d'abord une pause : 0 pour vibrer tout de suite.
            timings = new long[n + 1];
            for (int i = 0; i < n; i++) {
                long ms = list.get(i) instanceof Number ? ((Number) list.get(i)).longValue() : 0;
                timings[i + 1] = Math.max(0, Math.min(MAX_MS, ms));
            }
        } catch (JSONException e) {
            call.reject("pattern invalide");
            return;
        }
        long total = 0;
        for (long t : timings) total += t;
        if (total == 0) {
            call.resolve();
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            vibrator.vibrate(
                VibrationEffect.createWaveform(timings, -1),
                VibrationAttributes.createForUsage(VibrationAttributes.USAGE_ALARM)
            );
        } else {
            AudioAttributes alarm = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createWaveform(timings, -1), alarm);
            } else {
                vibrator.vibrate(timings, -1, alarm);
            }
        }
        call.resolve();
    }
}
