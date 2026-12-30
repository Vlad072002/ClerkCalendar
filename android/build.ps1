param([string]$SigningDirectory)
$ErrorActionPreference = "Stop"
$PSNativeCommandUseErrorActionPreference=$true
Set-Location -LiteralPath $PSScriptRoot
$sdkRoot = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { $env:ANDROID_SDK_ROOT }
if (-not $sdkRoot) {throw "Set ANDROID_HOME to the Android SDK directory"}
$bt = (Resolve-Path "$sdkRoot/build-tools/36.0.0").Path
New-Item -ItemType Directory -Path 'assets','res/mipmap-xxxhdpi','gen','classes','dex' -Force | Out-Null
$platform = (Resolve-Path "$sdkRoot/platforms/android-36/android.jar").Path
node ../build.cjs --android
node -e "const {Resvg}=require('@resvg/resvg-js'),fs=require('fs');fs.writeFileSync('res/mipmap-xxxhdpi/app.png',new Resvg(fs.readFileSync('../icon.svg'),{fitTo:{mode:'width',value:192}}).render().asPng())"
& "$bt/aapt2.exe" compile --dir res -o resources.zip
& "$bt/aapt2.exe" link -I "$platform" -A packed --manifest AndroidManifest.xml --java gen -o unsigned.apk resources.zip
$files=Get-ChildItem src,gen -Recurse -File -Filter '*.java' | ForEach-Object {$_.FullName}
javac -J-Xmx256m --release 8 -encoding UTF-8 -classpath "$platform" -d classes $files
jar cf app-classes.jar -C classes .
java -Xmx320m -cp "$bt/lib/d8.jar" com.android.tools.r8.D8 --min-api 28 --lib "$platform" --output dex app-classes.jar
jar uf unsigned.apk -C dex classes.dex
& "$bt/zipalign.exe" -f -P 16 4 unsigned.apk aligned.apk
$identity = if ($SigningDirectory) { (Resolve-Path -LiteralPath $SigningDirectory).Path } else { $PSScriptRoot }
$keyFile = Join-Path $identity 'clerk-local.p12'
$passwordFile = Join-Path $identity 'clerk-local.xml'
if ($SigningDirectory -and (!(Test-Path -LiteralPath $keyFile) -or !(Test-Path -LiteralPath $passwordFile))) {
 throw "Existing signing identity is incomplete."
}
if (-not (Test-Path -LiteralPath $keyFile)) {
 $secret=[Convert]::ToBase64String([System.Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
 ConvertTo-SecureString -AsPlainText $secret -Force | Export-Clixml -LiteralPath 'clerk-local.xml'
 $env:CLERK_SIGNING_PASS=$secret
 keytool -genkeypair -storetype PKCS12 -keystore clerk-local.p12 -storepass:env CLERK_SIGNING_PASS -alias clerkcalendar -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=ClerkCalendar Local Build"
} else {
 $secret=Import-Clixml -LiteralPath $passwordFile
 $env:CLERK_SIGNING_PASS=[System.Net.NetworkCredential]::new("",$secret).Password
}
try{
 java -Xmx192m -jar "$bt/lib/apksigner.jar" sign --ks $keyFile --ks-pass env:CLERK_SIGNING_PASS --ks-key-alias clerkcalendar --out signed.apk aligned.apk
 java -Xmx192m -jar "$bt/lib/apksigner.jar" verify --verbose signed.apk
 & "$bt/zipalign.exe" -c -P 16 4 signed.apk
 node ../verify-apk.cjs
 Copy-Item -LiteralPath signed.apk -Destination '../ClerkCalendar.apk' -Force
} finally {Remove-Item Env:CLERK_SIGNING_PASS}
