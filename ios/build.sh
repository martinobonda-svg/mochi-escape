set -eu
mkdir -p tmp
cd tmp
curl -fsSL --retry 3 https://github.com/martinobonda-svg/mochi-escape/releases/download/mochi-update-0.0.86-48966085055/MOCHI-ESCAPE-0.0.86.apk -o game.apk
echo '7bd5db4376b0c89b66856b054dbfa2e6fdf3628b4cb596e1a0dceaa4d2e7e7db  game.apk' | shasum -a 256 -c -
unzip -q game.apk 'assets/*'
for sdk in iphoneos iphonesimulator; do
  dir="$sdk/Payload/Mochi.app"
  mkdir -p "$dir"
  cp -R assets "$dir/Game"
  cp ../../radura/runa-icon.png "$dir/Icon.png" 2>/dev/null || cp ../radura/runa-icon.png "$dir/Icon.png"
  target=arm64-apple-ios16.0
  platform=iPhoneOS
  if [ "$sdk" = iphonesimulator ]; then
    target="$(uname -m)-apple-ios16.0-simulator"
    platform=iPhoneSimulator
  fi
  xcrun --sdk "$sdk" swiftc -parse-as-library -O -sdk "$(xcrun --sdk "$sdk" --show-sdk-path)" -target "$target" ../ios/App.swift -o "$dir/Mochi"
  cat > "$dir/Info.plist" <<EOF
<plist version="1.0"><dict>
<key>CFBundleIdentifier</key><string>com.mochiescape.puzzle</string>
<key>CFBundleExecutable</key><string>Mochi</string>
<key>CFBundleName</key><string>Mochi Escape</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>0.0.86</string>
<key>CFBundleVersion</key><string>107</string>
<key>CFBundleIconFiles</key><array><string>Icon.png</string></array>
<key>MinimumOSVersion</key><string>16.0</string>
<key>CFBundleSupportedPlatforms</key><array><string>$platform</string></array>
<key>UIDeviceFamily</key><array><integer>1</integer></array>
<key>UILaunchScreen</key><dict/>
<key>UISupportedInterfaceOrientations</key><array><string>UIInterfaceOrientationPortrait</string></array>
</dict></plist>
EOF
  codesign --force --sign - "$dir"
done
id=$(xcrun simctl list devices available -j | python3 -c 'import json,sys; print(next(d["udid"] for group in json.load(sys.stdin)["devices"].values() for d in group if d["name"].startswith("iPhone")))')
xcrun simctl boot "$id"
xcrun simctl bootstatus "$id" -b
xcrun simctl install "$id" iphonesimulator/Payload/Mochi.app
xcrun simctl launch "$id" com.mochiescape.puzzle
container=$(xcrun simctl get_app_container "$id" com.mochiescape.puzzle data)
for i in {1..60}; do test -f "$container/Documents/loaded" && break; sleep 2; done
test -f "$container/Documents/loaded"
cd iphoneos
zip -qr ../../MOCHI-ESCAPE-0.0.86-da-firmare.ipa Payload
