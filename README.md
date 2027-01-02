# Yared Hymn Tracker 2.8.1

Open **www/index.html** directly in a browser for a self-contained trial. The file includes the player, practice tools, PDF reader, OCR model, and a short instrumental exercise. No local web server, account or GitHub upload is needed to practice with local files.

## Repair an existing Google Sheets connection

If sync reports “Unknown action”, follow the existing Sheet instructions in **google-sheets-sync/SETUP.md**. The replacement script also works with the installed 2.8 app. In 2.8.1, open **Settings → Google Sheets sync → Test connection** to check the name of the Sheet without sending your hymns. **Sync help & script update** lets you copy or save the same script.

## Pause and continue a lesson

Open a hymn and choose **Learn → Teacher** or **Learn → Continuous**. Pick a section length, an A–B range or a group of marked phrases. Tap **Start**. Teacher repeats the section until you move on. Continuous advances after the number of repeats you choose.

- **Listen** plays the section. **Your turn** shows how long you have to sing. Playback returns automatically when the countdown finishes.
- **Pause** holds the lesson until you choose **Start**. A pause while listening saves the playback position. A pause during your turn replays that section from its start without spending a repeat. The mini player uses the same controls.
- **Say “Start”** is optional. Pause, tap that button and say “Start” once. Use it while the app is open and the phone is unlocked. The device’s speech service may process audio online. Tap **Start** if speech recognition is unavailable. Yared does not continuously listen for a command.
- **Reopen a paused lesson** by opening the same hymn and tapping **Start** on its saved lesson card. Yared remembers one lesson per hymn on this device, including the repeat, phrases and reviews. Keep the same browser or app storage, audio and phrase markers. This local position is independent of backups and Sheets. **Stop**, completing Continuous or **Clear saved lesson** removes it.

## Practicing with the phone locked

Build and install the Android app from this version for screen-off lessons. Start while the phone is unlocked. For best results, use downloaded audio and wait for **Screen-off playback active** before locking. Android plays the recording and times the response intervals through its media playback service. The notification can pause or resume the lesson. The sleep timer, audio interruptions and unplugging headphones can pause playback. Closing the app from Recents or forcing it to stop ends background playback.

For local audio, the app prepares a temporary copy in its private cache and deletes it when the lesson ends. It needs room for the recording. Audio over 512 MB, unsupported formats or links and some device restrictions may trigger **Using browser playback**. For a streaming link, keep your connection active.

Standalone HTML and GitHub Pages use the browser player. It checks for a missed turn when the page wakes. You can choose **Keep screen awake during lessons** in supported browsers. It releases the screen lock on pause or stop. A browser can suspend audio or ask for another tap on **Start** after locking.

## Folder progress

Open **Library**. Each folder shows a bar, a percentage and the number of completed hymns. The total includes hymns inside subfolders. The selector beside **Progress** changes what counts across all folders. Searching and filtering leave these counts unchanged.

| Choice | A hymn counts when |
| --- | --- |
| Well Memorized (default) | Its rating is Well Memorized. |
| Practiced once | It has at least one recorded practice. |
| Learning or better | Its rating is Learning or Well Memorized. |
| Continuous completed | It has at least one completed Continuous session. |

The rule is saved with your preferences. Empty folders display 0%. The bar reaches 100% when every hymn qualifies. These choices leave Journey requirements and ratings unchanged.

## From child learner to መሪጌታ

Open **Journey** to see the village. Tap **My path** beneath it to preview the six stages. To try the trail before adding your music, open the instrumental sample on **Today**, then choose **Journey → ዜማ ቤት → Create course**.

1. Tap any house, select the hymns to study and create the course. The learner stands beside your next hymn. **Find hymn** jumps to it on a longer trail.
2. Practice and rate each hymn. The goal above the map shows the rating that counts as covered. When every hymn is covered, choose **Recall challenge** and recall each phrase without hints.
3. A perfect challenge in a new house moves the learner one stage up the path. Each house counts once, in any order. The fifth earns መሪጌታ and a graduation scene. Earlier house achievements count. Retakes and custom courses keep their own rewards.

The art is drawn on the device. Theme changes, uploaded map pictures, course locks and the option to turn game mode off are still available. Your device’s reduced motion setting pauses decorative animation and skips walking transitions.

## Watching a transfer

**Downloads** opens inside **Library**. The percentage sits under the current hymn. Other hymns wait in the order you selected or pasted them. Tap **Hide** and keep using the app, then tap **Downloading…** to return. Keep the page open while a batch runs. To stop, choose **Stop after this hymn**.

When the source gives a file size, the number is based on the bytes received. If the size is unavailable, Yared shows the amount received until the transfer finishes. A completed offline save shows 100%. Loading during playback measures the buffered part of the recording. A browser download started from an external audio link has its own progress in the browser.

Before switching files or devices, export your backup from the old copy. Browsers may give a new HTML file a separate local library. If it opens empty, restore the backup there.

## Download hymns and save folders

1. Tap **+ → Paste link** to add a song. **Use folders from this link** starts with the recognized music house and keeps its subfolders. Check the path and change it as needed. When adding from inside a library folder, Yared starts with that folder.
2. For a group, go to **Library → Batch add**. Paste one URL per line, or use `Title | Category | URL`. You can also pick local files. **Add & download all** adds the group, reuses matching links and tries each recording. **Review each hymn** lets you make changes first.
3. **Library → Downloads** lists the current filter or folder, including its subfolders. You can also use **Select → Download**, **Queue → Download queue**, or **••• → Save audio**. Choose **Keep offline** to store music for playback inside Yared. **Stop after this hymn** finishes the current item. **Retry failed** leaves successful items alone.
4. To keep separate files, use **Save audio file** for one track, **Save to folder** in a browser with folder access, **Save to Music** in the Android app or **Download ZIP** on any platform. Open a ZIP in the device's Files app and extract it to create the folders. For large collections, export a few folders at a time.
5. Choose whether to include **Lyrics**, **Pages** and **Recordings**. Yared uses your chosen library path first, then a recognized link path, then month, celebration and category. With no usable information, it files the hymn under **Unsorted**. Existing unfiled links can be organized from Downloads with a confirmation. Check the paths before applying the change.

A folder export can contain these files.

| Example path | Contents |
| --- | --- |
| Yared music/ዜማ ቤት/mahlet yared/Hymn.mp3 | Original audio |
| Yared music/ዜማ ቤት/mahlet yared/Lyrics/Hymn.txt | Editable words |
| Yared music/ዜማ ቤት/mahlet yared/Lyrics/Hymn.lrc | Lines with timestamps when available |
| Yared music/ዜማ ቤት/mahlet yared/Pages/Hymn/Page 001.png | Scanned or imported page |
| Yared music/ዜማ ቤት/mahlet yared/Recordings/Hymn/01 Take.wav | A practice take, with its original format |

The Android app saves music under Music and other documents under Download. A ZIP keeps everything together. A file export is for listening, reading and sharing. Use **Export backup** to preserve progress and settings. Keep recordings and any exported private links safe.

### When a website allows playback but blocks direct browser downloads

The public Ethiopian Orthodox music archive allowed playback but did not give the browser permission to read the MP3 bytes during testing. Choose one of the following routes.

- **HTML on a phone** — In Downloads, press and hold **Open MP3** and choose **Download link**, or open the audio and use its download menu. Return to the hymn, tap **Attach file** and choose the saved MP3. This keeps its web link. **Attach several files** matches unique original filenames on selected links. Use **Attach file** for duplicates and renamed files. **Save link list** makes a text file for an external download manager.
- **Local desktop launcher** — Extract the project ZIP on a computer with Python 3.9 or newer. From its folder run `python3 Yared-local.py` on macOS or Linux, or `py Yared-local.py` on Windows. Leave the terminal open. If a browser does not open, use the address printed there. Paste one or more public archive URLs through **Batch add**. The launcher reads supported HTTPS audio files under ethiopianorthodox.org/churchmusic/ on your computer. It listens only on 127.0.0.1 port 8765 and serves no other local files. Press Ctrl+C when done. This browser origin has its own library. Export files or a backup to move them to a phone.
- **Installed Android app** — The included Android source uses a native downloader first. This ZIP contains the project for building the app.
- **Connected Google Sheet** — If you already use the optional integration, Yared can request the recording through your own script. The link is sent to your configured deployment. The script has a 45 MB audio limit. It may also be subject to Google service quotas.

### Paste or scan lyrics

Use **Paste** in Add or Edit, or **Paste lyrics** in the player's Lyrics panel. Use the keyboard or long-press menu if the browser blocks clipboard access. **Letters only** cleans pasted text. **Undo** restores the previous text after paste, cleaning or scan insertion.

In **Lyrics & OCR**, select a saved page, choose images or paste a clipboard image. Both **Skip small signs above letters** and **Amharic letters only** start enabled. The first option masks small, detached marks above the letter rows on a working copy. The second keeps the Ethiopic syllabary, spaces and line breaks. **Show raw text** reveals unfiltered OCR output for that scan. To read the original image without masking, turn off sign removal and scan again. Check the draft before choosing **Use this text** or **Append**, then save the lyrics. Signs touching the letters, tilted pages, handwriting and unusual fonts can still cause errors. Attach images in Add or Edit to keep them as pages.

### Use the mini-player

Start playback, then leave Practice. The top row moves between hymns. The lower **Prev part** and **Next part** buttons step through marked phrases, then use timed lyric lines when phrases are absent. With neither, the buttons move ten seconds. An active A–B loop or Teacher or Continuous session uses its own segments. The course player has the same part controls.

## A two-minute tour

1. On **Today**, select **Try a sample**. The 12-second instrumental exercise has three marked phrases and timed cues. It is a synthetic listening exercise. No hymn recording has been supplied with it.
2. Tap **Play**, then **Learn → Join phrases**. Listen to the end of one phrase and the start of the next. Sing during the pause. Try **Hint**, **Check answer**, and a self-rating.
3. Open **Test** to record or import your voice. Use **Compare two takes** for an earlier and later attempt. The microphone depends on browser permissions. If a file viewer shows a static page, open the downloaded HTML in a full browser.
4. Return to **Today** to adjust the practice goal or resume a lesson. In **Library**, tap a hymn to practice. Tap the three-dot button to edit, favorite, queue, download or create a lesson.
5. In **Journey**, choose ዜማ ቤት to create a first course with the sample. Set the completion rule under the course map. In **Progress**, review your sessions, difficult phrases and achievements.

## Keep your library

The app stores data on the current device in the current browser profile. Opening an HTML file, an installed app and a hosted site can give you different libraries. A file viewer may deny storage. If Yared shows **Temporary session**, export before closing. Keep a backup before switching devices, clearing browser data, changing your installation or installing a differently signed APK.

Use **Settings → Storage, backups & trash → Export backup**. Keep this JSON file private. It can include recordings, old audio retained for recovery, active hymns, images, courses, XP, queue, history, appearance, rhythm patterns, plans and classroom records. Trash and sync credentials are excluded. Confirm the file was saved before deleting any originals. Large libraries need free memory for export and restore.

**Import backup** accepts the older format and the 2.5 format. Review the preview. **Restore and update** updates matching hymns and the included settings and keeps unrelated hymns. **Only add new hymns** preserves current settings. Restore an accidentally deleted hymn from Trash before emptying it. If a replacement recording fails, check **Previous audio** in Storage.

## Practice and teaching

- **Today** prioritizes difficult, new and due phrases, upcoming celebrations and assigned lessons. Times are estimates. A small library may finish early. Use **View plan** to start over. A session saved mid-lesson resumes at the current step.
- **Listen** includes A–B repeats and time-stamped notes. **Learn** includes Teacher, Continuous and Phrases. **Test** hides the words for recall. Accuracy comes from the learner or teacher. There is no automatic singing or pitch grade.
- **Lyrics** offers full text, opening words, hidden text and original pages. Add a PDF or photo from Edit. Digital PDFs supply text when available. For scans, run offline OCR, correct the draft, then choose **Save & time lines**. Tap each lyric line on its first syllable and assign a page number. Select **Pages** for automatic turns. Clear, upright Ethiopic print works best. The embedded Amharic model can misread Geʽez, notation and handwriting. Try smaller batches on a low-memory device.
- **Kebero** in the player saves the rhythm, tempo, first beat, count-in and drum volume per hymn. Use **Set first beat now** to re-align during playback. Create and save a custom rhythm in the rhythm studio. The presets are editable practice examples.
- **Calendar** displays Gregorian and Ethiopian days. Choose a date, name the celebration, set minutes and select hymns. Rehearsal switches to the full playlist in the final two days. Choose dates according to your own church calendar.
- **Journey** offers five house courses, custom courses, optional locks, self-rated recall challenges and cosmetic rewards. Practice earns 10 XP and 2 coins per hymn per day. Independent recall adds 15 XP and 4 coins per hymn per day. A later successful recall on another day earns a one-time phrase bonus. A course milestone and a perfect challenge each pay once. Changing a rating alone cannot repeatedly award XP.
- **Today → Lessons** supports file exchange. Create a lesson, select hymns with local media, add instructions, and optionally include notes. Save the JSON file and send it yourself. The student chooses **Open a file** to preview and import it. After recording a lesson hymn, the student saves a submission with a single selected take. The teacher opens the submission, adds timed comments and a mastery grade, then saves a feedback file. Open it in the same student library that submitted the take. Feedback comments refer to the student's recording. These exchanges work offline. They do not create online accounts.
- **Reminders** in a browser can save a recurring calendar event. Import the .ics into your calendar once and check its alert settings. The Android app schedules reminders locally, subject to notification permission and system scheduling.

## Project contents

| Path | Purpose |
| --- | --- |
| Yared-local.py | Optional desktop launcher for direct archive downloads |
| www/index.html | The same standalone page distributed separately |
| www/sw.js and manifest.webmanifest | Offline web shell for a hosted copy |
| google-sheets-sync/ | Optional two-way catalog sync and setup guide |
| native-templates/ | Android playback controls, reminders, widget, file handling and sharing |
| .github/workflows/ | Android debug APK build and GitHub Pages deployment |
| Third-party-notices.txt | Licenses for bundled offline libraries |
| TESTING.md | Tested workflows and checks for a physical device and a live Sheet |

### Optional hosting and Android

Preserve the hidden **.github** directory and put the contents of this archive at the repository root. Review existing repository changes and back up data before replacing files. The included workflows run on main or by manual dispatch. For Pages, select **GitHub Actions** as the Pages source. Only the www directory is published. A first online visit installs the web shell. Remote audio still needs connectivity until downloaded.

**Build Android APK** generates the Android project with Capacitor, adds the supplied native files and builds a debug APK. The artifact is named **yared-hymn-tracker-apk**. This source archive contains no compiled APK or release signing key. A debug build from a different key may require a fresh installation. Always export first. Teacher and Continuous use the native playback service. Ordinary playback still uses the web player.

For optional Sheets sync, see **google-sheets-sync/SETUP.md**. The client continues to use sync format 25.
