# ClerkCalendar

Calendar at mga paalala para sa Ward 6. Isang prototype na gumagana sa browser at Android 9 pataas.

[Web calendar](https://vlad072002.github.io/ClerkCalendar/) · [Download Android APK](https://github.com/Vlad072002/ClerkCalendar/releases/latest/download/ClerkCalendar.apk) · [Gabay sa paggamit](https://github.com/Vlad072002/ClerkCalendar/releases/latest/download/ClerkCalendar-design.pdf)

![Ward 6 calendar with sample schedules](docs/calendar.png)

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

Pindutin ang **Set up Android alarms**. Payagan ang notifications, Alarms & reminders at full-screen alerts kung available. Gamitin ang **Test alarm in 10 seconds** at suriin ang alarm volume. Tumutunog ito isang oras bago ang totoong schedule. Kung wala nang isang oras bago ang event nang idagdag ito, tutunog sa oras ng event. May 5-minute snooze, Dismiss at awtomatikong paghinto makalipas ang 10 minuto. Walang tunog mula sa sample records. Sa browser, puwede mong i-save ang personal calendar file.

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

The build generates a local signing identity on first use. Keep the keystore and its local password file private and backed up. A new signing identity cannot update a copy signed by a different key.

To run the alarm timing tests with the JDK alone, use the following commands.

```sh
javac -d android/clocktest android/src/Plan.java android/ClockTest.java
java -ea -cp android/clocktest ph.ward6.clerkcalendar.ClockTest
```

The APK signature, browser workflows, QR image transfer and alarm timing logic were checked. Physical-device sound, lock screen behavior and camera capture still need device testing.
