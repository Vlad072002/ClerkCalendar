# ClerkCalendar

Calendar at mga paalala para sa Ward 6. Isang prototype na gumagana sa browser at Android 9 pataas.

[Web calendar](https://vlad072002.github.io/ClerkCalendar/) · [Download Android APK](https://github.com/Vlad072002/ClerkCalendar/releases/latest/download/ClerkCalendar.apk) · [Gabay sa paggamit](https://github.com/Vlad072002/ClerkCalendar/releases/latest/download/ClerkCalendar-design.pdf)

**v1.2.0** · May Family Home Evening (FHE) tile at siyam na pagpipiliang tunog. Walang nakaabang na activities, reminders o member records sa unang bukas.

![Ward 6 calendar on first launch](docs/calendar.png)

## Update sa Android

Kung v1.1.0 ang gamit mo, pindutin ang **WC → Check for updates → Update now** at kumpirmahin sa Android. Para sa v1.0, i-install ang **ClerkCalendar.apk** sa ibabaw ng regular na app. Huwag mag-uninstall para manatili ang mga naka-save na entry. Hiwalay ang data ng ClerkCalendar Preview.

Simula sa v1.1.0, awtomatikong titingnan ng app ang pinakabagong stable release sa GitHub sa pagbukas o pagbalik sa app, hanggang isang beses kada oras pagkatapos ng matagumpay na check. Kung may mas bagong bersyon, piliin ang **Update now** o **Later**. Ang app ang magda-download at magsusuri ng APK. Kung hingin ng Android, payagan ang ClerkCalendar na magbukas ng installer. Kumpirmahin ang update sa Android.

Kailangan ng internet para sa update. Walang isinasamang calendar o member data sa request.

## Family Home Evening at mga tunog

- **Family Home Evening** — Pumili ng petsa at pindutin ang + sa FHE tile para magdagdag ng activity. Puwedeng ulitin linggo-linggo, i-filter, at ibahagi. I-update ang dalawang device bago maglipat ng FHE schedule.
- **Alarm sounds** — Pakinggan ang apat na piano hymn, apat na orihinal na instrumental, at isang maikling chime. Piliin ang tunog ng bawat grupo sa **Choose sounds by activity**, tapos pindutin ang **Save choices**.
- **My audio** — Puwedeng gumamit ng isang sariling audio file hanggang 3 MB at 60 segundo. Sa device lang ito itatago.
- **Android alarms** — Unti-unting lalakas ang ringtone sa unang tatlong segundo. Tahimik pa rin ang banner habang ginagamit ang phone kung naka-on ang **Banner only**.

![Alarm sounds in ClerkCalendar](docs/sounds.png)

| Gamit | Tunog | Pinagmulan |
|---|---|---|
| Ward 6 at ordinances | I Need Thee Every Hour | [Waves of Glory, 1905, no. 171](https://hymnary.org/hymn/WoG1905/171) |
| Sacrament | Sweet Hour of Prayer | [Hallowed Hymns New and Old, 1908, no. 154](https://hymnary.org/hymn/HHNO1908/154) |
| Calling | Called to Serve | [Primary Song Book, 1920, no. 116](https://archive.org/details/primary-song-book-1920) |
| Baptism | Still Waters | Original |
| Relief Society | Kind Hands | Original |
| Youth, Young Women at YSA | Bright Steps | Original |
| Elders Quorum | The Spirit of God | [Relief Society Song Book, 1919, no. 38](https://www.hymnwiki.org/wiki/images/3/33/038_The_Spirit_of_God_Like_a_Fire.pdf) |
| Family Home Evening | Home Together | Original |
| Opsyonal na chime | Morning Bell | Original |

Ginamit ang [FreePats Upright Piano KW](https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html#UprightKW) para sa bagong piano renditions ng apat na hymn. Ginawa sa Sound ang limang orihinal na tunog.

## Subukan ang app

- **Calendar** — Magdagdag ng activity para sa Ward 6, Relief Society, EQ (Elders Quorum), Young Women, Youth, o Young Single Adults. May babala kapag sabay ang oras, miyembro, grupo, o lugar. Hindi mase-save ang eksaktong duplicate.
- **Sacrament** — Itala ang meeting program, mga speaker, panalangin at hymn numbers.
- **Callings** — I-check ang Called, pagkatapos ang Set apart / Blessed. Ilagay ang pangalan ng gumawa nito at ang petsa. Pindutin ang Save progress.
- **Baptisms at Ordinances** — Itala ang pangalan, petsa, oras at lugar. Sa Ordinances, puwede kang mag-type ng sariling uri at maglagay ng pangalan sa Performed by.
- **Members Audit** — Gumawa ng checklist ng impormasyong kulang sa bawat miyembro. Lagyan ng check ang Received kapag nakuha na ang impormasyon.

## QR transfer

Sa unang device, piliin ang **Share schedule**, petsa at grupo. Sa **Share by QR**, piliin ang events at mga note na gusto mong isama. Pindutin ang **Show QR**. Sa pangalawang device, buksan ang **Scan QR** at i-scan ang bawat code. Puwede rin ang saved QR image. Suriin ang preview bago pindutin ang **Import**.

Manual ang transfer. Kailangang ulitin ang pag-scan para sa mga pagbabago. Maa-update ang event na pareho ang ID. Kapag binura ang event sa isang device, mananatili ito sa kabila hanggang burahin din doon. Parehong lokal na oras ang ginagamit sa dalawang device.

## Android alarm

Pindutin ang **Set up Android alarms**. Payagan ang notifications, Alarms & reminders at full-screen alerts kung available. Para sa event na idinagdag nang wala pang isang oras bago magsimula, sa oras ng event ang paalala.

- Kapag ginagamit ang phone, **Banner only while using my phone** ang default. Notification lang ang ipapadala habang unlocked. Maaaring itago ng Game Mode o Do Not Disturb ang banner.
- Kapag naka-lock o patay ang screen, tutunog ang alarm. May 5-minute snooze, Dismiss at awtomatikong paghinto makalipas ang 10 minuto.
- Gamitin ang **Test alarm in 10 seconds** habang unlocked para sa banner. Ulitin habang naka-lock para sa tunog. Sa web, puwede mong i-save ang personal calendar file.

## Privacy

Public ang code at demo. Sa browser o phone lang nakatago ang mga record. Walang account system, server-side database o awtomatikong cloud sync. Hindi opisyal na record system ang prototype. Gumamit muna ng sample data. Ang sinumang may access sa device o browser profile ay maaaring makabasa ng lokal na data. Maaaring mawala ang data kapag na-clear ang storage o na-uninstall ang app.

Ang schedule export ay para sa activities at sacrament meetings. Hindi kasama ang personal na records at meeting assignments. Ang mga note na pinili para sa QR ay mababasa ng sinumang makakakita ng code.

## Build and test

Use Node.js 22 or later with npm. Run these commands in the repository root.

```sh
npm ci
npm run build
npm start
```

The self-contained web app is generated in `docs/index.html`. The preview server runs on port 5148. Run `npm test` in another terminal with Microsoft Edge installed. The tests use isolated browser profiles.

The Android build uses PowerShell 7 on Windows, a JDK 21 installation on PATH, Android SDK Platform 36, and Build Tools 36.0.0. Set `ANDROID_HOME` to the SDK root. After building the web app, run the following in PowerShell.

```powershell
./android/build.ps1
```

The build generates a local signing identity on first use. Keep the keystore and its local password file private and backed up. A new signing identity cannot update a copy signed by a different key. To reuse a signing identity from a separate directory, supply its absolute path with `-SigningDirectory`. The build checks the packaged audio paths, compression and file contents before copying the APK.

To run the alarm timing tests with the JDK alone, use the following commands.

```sh
javac -d android/clocktest android/src/Plan.java android/ClockTest.java
java -ea -cp android/clocktest ph.ward6.clerkcalendar.ClockTest
```

For later releases, keep the application ID and signing key, increase the Android version code, and match the three-part version name to a stable GitHub tag such as v1.1.0. Upload the signed APK as ClerkCalendar.apk. The updater checks the GitHub release digest, package name, version code and signing certificate before opening Android’s installer.

The APK signature, upgrade data, browser workflows, QR image transfer, alert selection and GitHub release download were checked. The Android installer flow, banners, audio and camera have not been verified on a physical device.
