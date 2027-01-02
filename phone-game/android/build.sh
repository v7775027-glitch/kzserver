#!/bin/bash
# Сборка APK. Нужны JDK 17+, BT (папка build-tools), PLATFORM (android.jar), KEY (keystore), KEYPASS.
set -euo pipefail
cd "$(dirname "$0")"; O=build; rm -rf $O; mkdir -p $O/classes $O/dex
"$BT/aapt2" compile --dir res -o $O/res.zip
"$BT/aapt2" link -o $O/raw.apk -I "$PLATFORM" --manifest AndroidManifest.xml -A ../web $O/res.zip
javac -nowarn -source 8 -target 8 -classpath "$PLATFORM:$BT/core-lambda-stubs.jar" -d $O/classes $(find src -name '*.java')
"$BT/d8" --release --min-api 24 --lib "$PLATFORM" --output $O/dex $(find $O/classes -name '*.class')
(cd $O/dex && zip -q ../raw.apk classes.dex)
"$BT/zipalign" -f 4 $O/raw.apk $O/aligned.apk
"$BT/apksigner" sign --ks "$KEY" --ks-pass "pass:$KEYPASS" --out $O/trubka.apk $O/aligned.apk
"$BT/apksigner" verify --verbose $O/trubka.apk
