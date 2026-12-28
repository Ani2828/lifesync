package app.vercel.lifesync.twa;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Resets the boot-relative step baseline and resumes the step counter after reboot
 * only if the user turned auto-tracking on.
 */
public class StepBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (intent == null || !Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) return;
        StepStore.resetBaselineAfterBoot(context);
        if (StepStore.isEnabled(context)) {
            StepCounterService.startIfPermitted(context);
        }
    }
}
