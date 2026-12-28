package app.vercel.lifesync.twa;

import android.Manifest;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorManager;
import android.net.Uri;
import android.os.Build;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Local-only persistent store for LifeSync's built-in hardware step counter.
 * Uses Android's Sensor.TYPE_STEP_COUNTER directly with zero third-party health apps.
 */
final class StepStore {
    private static final String PREFS = "lifesync_step_counter";
    private static final String KEY_ENABLED = "tracking_enabled";
    private static final String KEY_LAST_RAW = "last_raw_sensor";
    private static final String DAY_PREFIX = "daily_";
    private static final int MAX_SYNC_DAYS = 30;
    private static final int MAX_KEEP_DAYS = 60;

    private StepStore() {}

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static String todayKey() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
    }

    static boolean hasStepSensor(Context ctx) {
        SensorManager sm = (SensorManager) ctx.getSystemService(Context.SENSOR_SERVICE);
        return sm != null && sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER) != null;
    }

    static boolean hasActivityPermission(Context ctx) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return true;
        return ctx.checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION)
                == PackageManager.PERMISSION_GRANTED;
    }

    static boolean isEnabled(Context ctx) {
        return prefs(ctx).getBoolean(KEY_ENABLED, false);
    }

    static void setEnabled(Context ctx, boolean enabled) {
        SharedPreferences.Editor ed = prefs(ctx).edit().putBoolean(KEY_ENABLED, enabled);
        if (!enabled) {
            ed.putFloat(KEY_LAST_RAW, -1f);
        }
        ed.apply();
    }

    static void resetBaselineAfterBoot(Context ctx) {
        prefs(ctx).edit().putFloat(KEY_LAST_RAW, 0f).apply();
    }

    static int getTodaySteps(Context ctx) {
        return prefs(ctx).getInt(DAY_PREFIX + todayKey(), 0);
    }

    static String sensorStatus(Context ctx) {
        if (!hasStepSensor(ctx)) return "unavailable";
        return (isEnabled(ctx) && hasActivityPermission(ctx)) ? "on" : "off";
    }

    /**
     * Records a raw cumulative Sensor.TYPE_STEP_COUNTER reading (steps since boot)
     * and returns the updated step total for today.
     */
    static synchronized int recordRawSensor(Context ctx, float rawSteps) {
        SharedPreferences p = prefs(ctx);
        String today = todayKey();
        String dayKey = DAY_PREFIX + today;
        int currentToday = p.getInt(dayKey, 0);
        float lastRaw = p.getFloat(KEY_LAST_RAW, -1f);

        int delta = 0;
        if (lastRaw < 0f) {
            // First reading since enabling: establish baseline without dumping pre-install steps.
            delta = 0;
        } else if (rawSteps >= lastRaw) {
            delta = Math.round(rawSteps - lastRaw);
        } else {
            // Device rebooted: counter restarted from 0.
            delta = Math.round(Math.max(0f, rawSteps));
        }

        // Guard against impossible sensor spikes.
        if (delta < 0 || delta > 100000) {
            delta = 0;
        }

        int updated = Math.min(250000, currentToday + delta);
        SharedPreferences.Editor ed = p.edit()
                .putFloat(KEY_LAST_RAW, rawSteps)
                .putInt(dayKey, updated);
        pruneOldDays(p, ed);
        ed.apply();
        return updated;
    }

    private static void pruneOldDays(SharedPreferences p, SharedPreferences.Editor ed) {
        List<String> keys = new ArrayList<>();
        for (String k : p.getAll().keySet()) {
            if (k.startsWith(DAY_PREFIX)) keys.add(k);
        }
        if (keys.size() <= MAX_KEEP_DAYS) return;
        Collections.sort(keys);
        int removeCount = keys.size() - MAX_KEEP_DAYS;
        for (int i = 0; i < removeCount; i++) {
            ed.remove(keys.get(i));
        }
    }

    static String buildSyncPayload(Context ctx) {
        Map<String, ?> all = prefs(ctx).getAll();
        List<String> dayKeys = new ArrayList<>();
        for (String k : all.keySet()) {
            if (k.startsWith(DAY_PREFIX)) dayKeys.add(k);
        }
        Collections.sort(dayKeys);
        int start = Math.max(0, dayKeys.size() - MAX_SYNC_DAYS);
        StringBuilder sb = new StringBuilder();
        for (int i = start; i < dayKeys.size(); i++) {
            String k = dayKeys.get(i);
            Object val = all.get(k);
            if (!(val instanceof Integer)) continue;
            int count = (Integer) val;
            if (count <= 0) continue;
            String date = k.substring(DAY_PREFIX.length());
            if (sb.length() > 0) sb.append(',');
            sb.append(date).append(':').append(count);
        }
        return sb.toString();
    }

    static Uri appendSyncParams(Context ctx, Uri baseUri) {
        Uri.Builder b = baseUri.buildUpon()
                .appendQueryParameter("ls_sensor", sensorStatus(ctx))
                .appendQueryParameter("ls_t", String.valueOf(System.currentTimeMillis()));
        String payload = buildSyncPayload(ctx);
        if (!payload.isEmpty()) {
            b.appendQueryParameter("ls_steps", payload);
        }
        return b.build();
    }
}
