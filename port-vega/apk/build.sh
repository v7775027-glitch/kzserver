#!/bin/bash
# Сборка APK: BT — папка build-tools, JAR — android.jar
set -e; : "${KEY_PASS:?задай пароль ключа}"; cd "$(dirname "$0")"; BT=${BT:?}; JAR=${JAR:?}; G=../game; unset JAVA_TOOL_OPTIONS
F=${1:?lite|med|max}; case $F in lite) M=l; ID=game.portvega.v3.lite; T='Port-Vega 3 Лайт';; med) M=m; ID=game.portvega.patrol.med; T='Port-Vega Медиум';; max) M='m h'; ID=game.portvega.v3.max; T='Port-Vega 3 Макс';; esac; O=PortVega-3.0-$F.apk
rm -rf build; mkdir -p build/assets/game/models build/cls build/res
cp -r $G/index.html $G/style.css $G/js $G/vendor build/assets/game/; for m in $M; do cp -r $G/models/$m build/assets/game/models/; done; mkdir -p build/assets/game/models/tex; case $F in lite) T_="surf_l";; med) T_="surf_l";; *) T_="surf";; esac; for t in asph conc grass sand soil $T_; do cp $G/models/tex/$t.webp build/assets/game/models/tex/; done; cp -r $G/models/st build/assets/game/models/; cp $G/models/*.json $G/models/voice.mp3 build/assets/game/models/
cp -r res build/r; sed -i "s|<string name=\"app\">[^<]*<|<string name=\"app\">$T<|" build/r/values/v.xml; mkdir -p build/src; echo "package game.portvega.patrol; class Flavor { static final String ID = \"$F\"; }" > build/src/Flavor.java
$BT/aapt2 compile --dir build/r -o build/res.zip
$BT/aapt2 link -o build/a.apk -I $JAR --rename-manifest-package $ID --manifest AndroidManifest.xml -A build/assets -0 glb -0 mp3 build/res.zip
javac -parameters -nowarn --release 11 -cp $JAR -d build/cls src/game/portvega/patrol/Main.java build/src/Flavor.java
$BT/d8 --release --min-api 24 --lib $JAR --output build $(find build/cls -name '*.class')
(cd build && zip -q a.apk classes.dex)
$BT/zipalign -f 4 build/a.apk build/b.apk
[ -f key.jks ] || keytool -genkeypair -keystore key.jks -storepass "$KEY_PASS" -keypass "$KEY_PASS" -alias pv -keyalg RSA -keysize 2048 -validity 12000 -dname "CN=Port Vega" 2>/dev/null
$BT/apksigner sign --v1-signing-enabled true --ks key.jks --min-sdk-version 21 --ks-pass pass:"$KEY_PASS" --out $O build/b.apk
$BT/apksigner verify --verbose $O | head -5; $BT/aapt2 dump badging $O | head -6; rm -f $O.idsig; ls -la $O
