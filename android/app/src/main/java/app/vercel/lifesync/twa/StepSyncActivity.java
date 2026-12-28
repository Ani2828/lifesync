package app.vercel.lifesync.twa;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.text.NumberFormat;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Clean native control screen for LifeSync's built-in phone step counter.
 * Opened via the "Step Counter" app shortcut, the persistent step notification,
 * or the lifesync://steps link inside LifeSync Health.
 */
public class StepSyncActivity extends Activity implements SensorEventListener {
    private static final int REQ_PERMISSIONS = 2041;
    private static final String HEALTH_URL = "https://lifesync-ten-swart.vercel.app/health";

    private TextView countView;
    private TextView statusView;
    private TextView hintView;
    private Button toggleBtn;
    private SensorManager sensorManager;
    private Sensor stepSensor;
    private boolean listenerActive;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        sensorManager = (SensorManager) getSystemService(SENSOR_SERVICE);
        if (sensorManager != null) {
            stepSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        }
        setContentView(buildUi());
        refreshUi();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (StepStore.isEnabled(this) && StepStore.hasActivityPermission(this) && stepSensor != null) {
            StepCounterService.startIfPermitted(this);
            try {
                listenerActive = sensorManager.registerListener(this, stepSensor, SensorManager.SENSOR_DELAY_UI);
            } catch (SecurityException ignored) {
                listenerActive = false;
            }
        }
        refreshUi();
    }

    @Override
    protected void onPause() {
        if (listenerActive && sensorManager != null) {
            sensorManager.unregisterListener(this);
            listenerActive = false;
        }
        super.onPause();
    }

    @Override
    public void onSensorChanged(SensorEvent event) {
        if (event == null || event.values == null || event.values.length == 0) return;
        StepStore.recordRawSensor(this, event.values[0]);
        refreshUi();
    }

    @Override
    public void onAccuracyChanged(Sensor sensor, int accuracy) {
        // Not needed.
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode != REQ_PERMISSIONS) return;
        if (StepStore.hasActivityPermission(this) && stepSensor != null) {
            StepStore.setEnabled(this, true);
            StepCounterService.startIfPermitted(this);
            try {
                listenerActive = sensorManager.registerListener(this, stepSensor, SensorManager.SENSOR_DELAY_UI);
            } catch (SecurityException ignored) {
                listenerActive = false;
            }
        }
        refreshUi();
    }

    private void onToggleClick() {
        if (stepSensor == null) return;
        if (StepStore.isEnabled(this) && StepStore.hasActivityPermission(this)) {
            StepStore.setEnabled(this, false);
            StepCounterService.stopService(this);
            if (listenerActive && sensorManager != null) {
                sensorManager.unregisterListener(this);
                listenerActive = false;
            }
            refreshUi();
            return;
        }

        List<String> needed = new ArrayList<>();
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q &&
                checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION) != PackageManager.PERMISSION_GRANTED) {
            needed.add(Manifest.permission.ACTIVITY_RECOGNITION);
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
                checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            needed.add(Manifest.permission.POST_NOTIFICATIONS);
        }

        if (!needed.isEmpty()) {
            requestPermissions(needed.toArray(new String[0]), REQ_PERMISSIONS);
            return;
        }

        StepStore.setEnabled(this, true);
        StepCounterService.startIfPermitted(this);
        try {
            listenerActive = sensorManager.registerListener(this, stepSensor, SensorManager.SENSOR_DELAY_UI);
        } catch (SecurityException ignored) {
            listenerActive = false;
        }
        refreshUi();
    }

    private void syncAndOpenHealth() {
        Uri target = StepStore.appendSyncParams(this, Uri.parse(HEALTH_URL));
        Intent intent = new Intent(this, LifeSyncLauncherActivity.class);
        intent.setAction(Intent.ACTION_VIEW);
        intent.setData(target);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        startActivity(intent);
        finish();
    }

    private void refreshUi() {
        int steps = StepStore.getTodaySteps(this);
        String formatted = NumberFormat.getIntegerInstance(Locale.US).format(steps);
        countView.setText(formatted);

        boolean hasSensor = stepSensor != null;
        boolean enabled = StepStore.isEnabled(this);
        boolean permitted = StepStore.hasActivityPermission(this);

        if (!hasSensor) {
            statusView.setText("No hardware step sensor");
            statusView.setTextColor(Color.parseColor("#fca5a5"));
            hintView.setText("This phone does not expose a built-in step counter. You can still log steps manually in Health.");
            toggleBtn.setVisibility(View.GONE);
        } else if (enabled && permitted) {
            statusView.setText("Auto-counting active");
            statusView.setTextColor(Color.parseColor("#6ee7b7"));
            hintView.setText("Counting directly from your phone sensor — no Samsung Health or other apps needed.");
            toggleBtn.setVisibility(View.VISIBLE);
            toggleBtn.setText("Pause Auto-Count");
            toggleBtn.setBackground(roundedRect(Color.parseColor("#27272a"), dp(14)));
            toggleBtn.setTextColor(Color.parseColor("#f4f4f5"));
        } else if (enabled && !permitted) {
            statusView.setText("Permission needed");
            statusView.setTextColor(Color.parseColor("#fde047"));
            hintView.setText("Allow Physical Activity permission so LifeSync can read your phone step sensor.");
            toggleBtn.setVisibility(View.VISIBLE);
            toggleBtn.setText("Allow & Start");
            toggleBtn.setBackground(roundedRect(Color.parseColor("#38bdf8"), dp(14)));
            toggleBtn.setTextColor(Color.parseColor("#082f49"));
        } else {
            statusView.setText("Paused");
            statusView.setTextColor(Color.parseColor("#a1a1aa"));
            hintView.setText("Turn on Auto-Count to track daily steps directly on your phone with no external app.");
            toggleBtn.setVisibility(View.VISIBLE);
            toggleBtn.setText("Start Auto-Count");
            toggleBtn.setBackground(roundedRect(Color.parseColor("#38bdf8"), dp(14)));
            toggleBtn.setTextColor(Color.parseColor("#082f49"));
        }
    }

    private View buildUi() {
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setGravity(Gravity.CENTER_HORIZONTAL);
        root.setBackgroundColor(Color.parseColor("#0f1115"));
        root.setPadding(dp(24), dp(48), dp(24), dp(32));

        TextView kicker = new TextView(this);
        kicker.setText("LIFESYNC · PHONE SENSOR");
        kicker.setTextSize(TypedValue.COMPLEX_UNIT_SP, 11);
        kicker.setLetterSpacing(0.14f);
        kicker.setTextColor(Color.parseColor("#a1a1aa"));
        root.addView(kicker, wrapTop(0));

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setGravity(Gravity.CENTER_HORIZONTAL);
        card.setBackground(roundedRect(Color.parseColor("#181b22"), dp(22)));
        card.setPadding(dp(24), dp(28), dp(24), dp(26));

        LinearLayout.LayoutParams cardLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
        );
        cardLp.topMargin = dp(20);
        root.addView(card, cardLp);

        statusView = new TextView(this);
        statusView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        statusView.setTypeface(Typeface.DEFAULT_BOLD);
        card.addView(statusView, wrapTop(0));

        countView = new TextView(this);
        countView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 52);
        countView.setTypeface(Typeface.DEFAULT_BOLD);
        countView.setTextColor(Color.parseColor("#fafafa"));
        card.addView(countView, wrapTop(12));

        TextView unit = new TextView(this);
        unit.setText("steps today");
        unit.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        unit.setTextColor(Color.parseColor("#a1a1aa"));
        card.addView(unit, wrapTop(2));

        hintView = new TextView(this);
        hintView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        hintView.setTextColor(Color.parseColor("#d4d4d8"));
        hintView.setGravity(Gravity.CENTER);
        hintView.setLineSpacing(dp(3), 1f);
        LinearLayout.LayoutParams hintLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
        );
        hintLp.topMargin = dp(18);
        card.addView(hintView, hintLp);

        toggleBtn = new Button(this);
        toggleBtn.setAllCaps(false);
        toggleBtn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        toggleBtn.setTypeface(Typeface.DEFAULT_BOLD);
        toggleBtn.setOnClickListener(v -> onToggleClick());
        LinearLayout.LayoutParams btnLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(48)
        );
        btnLp.topMargin = dp(24);
        root.addView(toggleBtn, btnLp);

        Button syncBtn = new Button(this);
        syncBtn.setAllCaps(false);
        syncBtn.setText("Sync to LifeSync");
        syncBtn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 15);
        syncBtn.setTypeface(Typeface.DEFAULT_BOLD);
        syncBtn.setBackground(roundedRect(Color.parseColor("#facc15"), dp(14)));
        syncBtn.setTextColor(Color.parseColor("#18181b"));
        syncBtn.setOnClickListener(v -> syncAndOpenHealth());
        LinearLayout.LayoutParams syncLp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(48)
        );
        syncLp.topMargin = dp(12);
        root.addView(syncBtn, syncLp);

        return root;
    }

    private GradientDrawable roundedRect(int color, int radiusPx) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(color);
        d.setCornerRadius(radiusPx);
        return d;
    }

    private LinearLayout.LayoutParams wrapTop(int topDp) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
        );
        lp.topMargin = dp(topDp);
        return lp;
    }

    private int dp(int value) {
        return Math.round(TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP, value, getResources().getDisplayMetrics()
        ));
    }
}
