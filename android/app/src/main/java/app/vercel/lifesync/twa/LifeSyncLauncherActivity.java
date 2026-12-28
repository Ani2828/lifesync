package app.vercel.lifesync.twa;

import android.net.Uri;
import android.os.Bundle;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

/**
 * Wraps the standard TWA LauncherActivity to automatically pass the device's
 * locally recorded hardware step count into LifeSync on launch (no external apps).
 */
public class LifeSyncLauncherActivity extends LauncherActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        if (StepStore.isEnabled(this)) {
            StepCounterService.startIfPermitted(this);
        }
        super.onCreate(savedInstanceState);
    }

    @Override
    protected Uri getLaunchingUrl() {
        Uri base = super.getLaunchingUrl();
        if (base == null) return null;
        // Avoid duplicating parameters when launched from StepSyncActivity with fresh values.
        if (base.getQueryParameter("ls_sensor") != null || base.getQueryParameter("ls_steps") != null) {
            return base;
        }
        return StepStore.appendSyncParams(this, base);
    }
}
