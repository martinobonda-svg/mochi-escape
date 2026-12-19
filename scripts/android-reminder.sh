#!/usr/bin/env bash
# Short isolated delivery probe on the disposable CI AVD only. Package the
# actual receiver and icon with a one-screen launcher and a throwaway key.
set -euo pipefail
bt=$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)
platform=$(find "$ANDROID_HOME/platforms" -name android.jar | sort -V | tail -1)
src="$PWD/play/src/main"
pkg=com.mochiescape.puzzle
mkdir -p journey-proof
proof="$PWD/journey-proof"
cd "$(mktemp -d)"
mkdir classes res res/drawable
cp "$src/res/drawable/life_leaf.xml" res/drawable/
cp "$src/java/com/mochiescape/puzzle/LifeReminder.java" .
cat >AndroidManifest.xml <<'EOF'
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.mochiescape.puzzle">
  <uses-permission android:name="android.permission.POST_NOTIFICATIONS"/>
  <application android:label="Mochi tester">
    <receiver android:name=".LifeReminder" android:exported="false"/>
    <activity android:name=".TimerProbe" android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.MAIN"/>
        <category android:name="android.intent.category.LAUNCHER"/>
      </intent-filter>
    </activity>
  </application>
</manifest>
EOF
cat >TimerProbe.java <<'EOF'
package com.mochiescape.puzzle;
public class TimerProbe extends android.app.Activity {
  public void onCreate(android.os.Bundle state) {
    super.onCreate(state);
    if (!getIntent().getBooleanExtra("start",false)) return;
    long due=System.currentTimeMillis()+45000;
    LifeReminder.schedule(this,due);
    LifeReminder.cancel(this);
    if (!LifeReminder.schedule(this,due)||LifeReminder.scheduled(this)!=due)
      throw new IllegalStateException("Alarm missing");
    android.util.Log.i("MochiProbe","Armed");
  }
}
EOF
"$bt/aapt2" compile --dir res -o compiled.zip
"$bt/aapt2" link -I "$platform" --manifest AndroidManifest.xml --min-sdk-version 23 --target-sdk-version 36 --java . -o probe.apk compiled.zip
javac -source 8 -target 8 -cp "$platform" -d classes *.java com/mochiescape/puzzle/R.java
"$bt/d8" --lib "$platform" --min-api 23 classes/com/mochiescape/puzzle/*.class
zip -q probe.apk classes.dex
keytool -genkeypair -keystore test.p12 -alias probe -storepass testonly -keypass testonly -dname CN=Probe -keyalg RSA
"$bt/apksigner" sign --ks test.p12 --ks-pass pass:testonly probe.apk
"$ANDROID_HOME/emulator/emulator" -avd MochiOne -port 5554 -no-window -no-snapshot -no-boot-anim -no-audio -gpu software -feature -Vulkan -memory 3072 -cores 2 >emulator.log 2>&1 &
pid=$!
trap 'tail -12 emulator.log; adb emu kill || true' EXIT
until timeout 6 adb shell getprop sys.boot_completed 2>/dev/null | grep -q 1; do
  kill -0 "$pid" && ((SECONDS < 300)) || exit 1
  sleep 2
done
adb shell wm dismiss-keyguard
adb install -g probe.apk
adb shell am start -W -n "$pkg/.TimerProbe" --ez start true
sleep 3
adb logcat -d -s MochiProbe:I AndroidRuntime:E
adb shell input keyevent KEYCODE_HOME
sleep 4
adb shell am kill "$pkg"
adb shell dumpsys alarm | grep -F "$pkg" | head -15 || true
for i in {1..30}; do
  sleep 5
  adb shell dumpsys notification > notices.txt
  if grep -F "0|$pkg|317|" notices.txt | grep -q 'NotificationRecord'; then break; fi
done
grep -F "$pkg" notices.txt | cut -c1-220 | head -20 || true
adb shell dumpsys alarm | grep -F "$pkg" | head -15 || true
adb logcat -d | grep -E "LifeReminder|AndroidRuntime|Start proc .*mochiescape" | tail -20 || true
adb shell cmd statusbar expand-notifications
sleep 3
adb exec-out screencap -p > "$proof/cloud-timer.png"
adb shell uiautomator dump /sdcard/notice.xml
adb exec-out cat /sdcard/notice.xml | grep -q 'Il viaggio di Lea'
echo "PASS Android delivered the life reminder"
