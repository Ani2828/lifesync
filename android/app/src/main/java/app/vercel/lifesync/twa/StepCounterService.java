package app.vercel.lifesync.twa;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.IBinder;

import java.text.NumberFormat;
import java.util.Locale;

/**
 * Lightweight foreground service reading Android's hardware TYPE_STEP_COUNTER sensor.
 * Runs locally with zero dependency on Samsung Health, Health Connect, or Google Fit.
 */
public class StepCounterService extends Service implements SensorEventListener {
    static final String ACTION_START = "app.vercel.lifesync.twa.START_STEPS";
    static final String ACTION_STOP = "app.vercel.lifesync.twa.STOP_STEPS";
    private static final String CHANNEL_ID = "lifesync_steps_channel";
    private static final int NOTIFICATION_ID = 4207;
    private static final int BATCH_LATENCY_US = 5_000_000;

    private SensorManager sensorManager;
    private Sensor stepSensor;
    private boolean registered;
    private int lastNotifiedSteps = -1;

    static void startIfPermitted(Context ctx) {
        if (!StepStore.hasStepSensor(ctx) || !StepStore.hasActivityPermission(ctx)) return;
        Intent intent = new Intent(ctx, StepCounterService.class);
        intent.setAction(ACTION_START);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                ctx.startForegroundService(intent);
            } else {
                ctx.startService(intent);
            }
        } catch (Throwable ignored) {
            // Android 12+ may restrict background starts in rare states; next launch retries cleanly.
        }
    }

    static void stopService(Context ctx) {
        Intent intent = new Intent(ctx, StepCounterService.class);
        intent.setAction(ACTION_STOP);
        try {
            ctx.stopService(intent);
        } catch (Throwable ignored) {
            /* ignore */
        }
    }

    @Override
    public void onCreate() {
        super.onCreate();
        ensureChannel();
        sensorManager = (SensorManager) getSystemService(SENSOR_SERVICE);
        if (sensorManager != null) {
            stepSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        }
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_STOP.equals(intent.getAction())) {
            stopForegroundCompat();
            stopSelf();
            return START_NOT_STICKY;
        }
        if (!StepStore.isEnabled(this) || !StepStore.hasActivityPermission(this) || stepSensor == null) {
            stopForegroundCompat();
            stopSelf();
            return START_NOT_STICKY;
        }

        int todaySteps = StepStore.getTodaySteps(this);
        try {
            Notification notification = buildNotification(todaySteps);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH);
            } else {
                startForeground(NOTIFICATION_ID, notification);
            }
            lastNotifiedSteps = todaySteps;
        } catch (Throwable ignored) {
            stopSelf();
            return START_NOT_STICKY;
        }

        registerSensor();
        return START_STICKY;
    }

    private void registerSensor() {
        if (registered || sensorManager == null || stepSensor == null) return;
        try {
            registered = sensorManager.registerListener(
                    this,
                    stepSensor,
                    SensorManager.SENSOR_DELAY_NORMAL,
                    BATCH_LATENCY_US
            );
        } catch (SecurityException ignored) {
            stopSelf();
        }
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event == null || event.values == null || event.values.length == 0) return;
        int totalToday = StepStore.recordRawSensor(this, event.values[0]);
        if (totalToday != lastNotifiedSteps) {
            lastNotifiedSteps = totalToday;
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm != null) {
                try {
                    nm.notify(NOTIFICATION_ID, buildNotification(totalToday));
                } catch (Throwable ignored) {
                    /* ignore */
                }
            }
        }
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        // Not needed for TYPE_STEP_COUNTER.
    }

    @Override
    public void onDestroy() {
        if (registered && sensorManager != null) {
            sensorManager.unregisterListener(this);
            registered = false;
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private void stopForegroundCompat() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                stopForeground(STOP_FOREGROUND_REMOVE);
            } else {
                stopForeground(true);
            }
        } catch (Throwable ignored) {
            /* ignore */
        }
    }

    private void ensureChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (nm == null) return;
        NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Step Counter",
                NotificationManager.IMPORTANCE_LOW
        );
        channel.setDescription("Quiet on-device step count");
        channel.setShowBadge(false);
        nm.createNotificationChannel(channel);
    }

    private Notification buildNotification(int stepsToday) {
        Intent openIntent = new Intent(this, StepSyncActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent contentIntent = PendingIntent.getActivity(this, 0, openIntent, piFlags);

        String formatted = NumberFormat.getIntegerInstance(Locale.US).format(stepsToday);
        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                ? new Notification.Builder(this, CHANNEL_ID)
                : new Notification.Builder(this);

        return builder
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(formatted + " steps today")
                .setContentText("Tap to sync with LifeSync")
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setContentIntent(contentIntent)
                .build();
    }
}
