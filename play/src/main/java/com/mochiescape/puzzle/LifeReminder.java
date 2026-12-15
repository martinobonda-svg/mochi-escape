package com.mochiescape.puzzle;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.os.Build;

public final class LifeReminder extends BroadcastReceiver {
    static final String CHANNEL = "mochi_lives";
    private static final String KEY = "next_life";
    private static final int ID = 317;

    private static SharedPreferences prefs(Context context) {
        return context.getSharedPreferences("life_reminder", Context.MODE_PRIVATE);
    }

    static long scheduled(Context context) {
        long due = prefs(context).getLong(KEY, 0);
        if (due == 0) return 0;
        PendingIntent existing = PendingIntent.getBroadcast(context, ID, new Intent(context, LifeReminder.class),
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_NO_CREATE);
        return existing == null ? 0 : due;
    }

    private static PendingIntent alarm(Context context, long due) {
        Intent intent = new Intent(context, LifeReminder.class).putExtra(KEY, due);
        return PendingIntent.getBroadcast(context, ID, intent,
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static void cancel(Context context) {
        prefs(context).edit().remove(KEY).apply();
        context.getSystemService(AlarmManager.class).cancel(alarm(context, 0));
        context.getSystemService(NotificationManager.class).cancel(ID);
    }

    static boolean schedule(Context context, long due) {
        if (due <= System.currentTimeMillis()) return false;
        NotificationManager notices = context.getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 24 && !notices.areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT >= 26) {
            notices.createNotificationChannel(new NotificationChannel(CHANNEL, "Vite di Lea",
                NotificationManager.IMPORTANCE_DEFAULT));
            if (notices.getNotificationChannel(CHANNEL).getImportance() == NotificationManager.IMPORTANCE_NONE) return false;
        }
        prefs(context).edit().putLong(KEY, due).apply();
        context.getSystemService(AlarmManager.class).setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, due, alarm(context, due));
        return true;
    }

    @Override public void onReceive(Context context, Intent intent) {
        long due = intent.getLongExtra(KEY, 0);
        if (due <= 0 || due != scheduled(context)) return;
        prefs(context).edit().remove(KEY).apply();
        if (Build.VERSION.SDK_INT >= 33 && context.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) return;
        Notification.Builder notice = Build.VERSION.SDK_INT >= 26
            ? new Notification.Builder(context, CHANNEL) : new Notification.Builder(context);
        Intent open = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (open == null) return;
        notice.setSmallIcon(R.drawable.life_leaf).setContentTitle("Il viaggio di Lea")
            .setContentText("È ora di ritrovare Lea. Controlla le tue vite nel bosco.")
            .setAutoCancel(true).setContentIntent(PendingIntent.getActivity(context, ID, open,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        context.getSystemService(NotificationManager.class).notify(ID, notice.build());
    }
}
