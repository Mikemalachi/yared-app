# Yared 2.7 checks

## Version 2.7 checks

| Feature | Observed behavior in Chromium |
| --- | --- |
| Inline downloads | A controlled two-file stream showed 25% for a known length and a running byte count for an unknown length. The next title showed its waiting state. Hiding, rejoining and reopening kept two fetches for two files. No download dialog opened. |
| Playback | During an audio refresh, the meter appeared under the lyric area and beneath the title in the mini player. A simulated native progress source ignored unrelated transfer IDs and removed its listener and cache file. |
| Growth | An earlier mastered house counted on reload. A custom course, missed challenge and repeat pass added no stages. Passing the remaining houses in a test library produced the graduation scene and kept መሪጌታ after a second reload. One complete self-graded recall challenge was also exercised through the player. |
| Village and trail | Checked the five themes at widths of 320, 390, 760 and 1280 pixels. A 16-hymn trial covered locked nodes, the find button, drawing additional map sections, walking past completed hymns and reduced motion. |
| Packaging | Tested a standalone file in an offline browser. Checked the Pages and Android workflow syntax. The Pages workflow is unchanged from the corrected 2.6 package. |

## Other release checks

| Area | Result |
| --- | --- |
| Public MP3 | The supplied churchmusic link returned 17,871,225 bytes of MPEG audio without a cross-origin read permission header. The optional local launcher downloaded the recording through the app and the file export matched the original bytes. After reload, Chromium played the local copy with networking disabled. |
| Standalone file | Opened directly in Chromium without networking. Attached the downloaded MP3 to its saved link and checked playback, saved path, duration and offline availability after reload. |
| Lyrics | Tested clipboard text insertion, copy, letter filtering and undo. OCR matched three lines of printed Ethiopic text in a generated test page with smaller signs above the letters. A real page from this hymn book was unavailable. |
| Transport | Previous and next part stepped to 4.2 and 7.8 seconds on the sample while paused and stayed in the same hymn. Previous and next song changed tracks. Timed-line and fallback ten-second steps and A–B movement were exercised. |
| Batch | Repeated source URLs were reused. A simulated HTML response in place of audio failed without stopping the next download. Retry requested only the failed item. A stale response could not replace a changed link. |
| Files | Extracted a multi-hymn ZIP and checked audio and page bytes, lyric text and timed files. Duplicate titles acquired numbered filenames. Directory writing was exercised with a browser test directory. |
| Android | Simulated the JavaScript bridge for a file download, cache cleanup and chunked saving. Parsed Java templates. No physical Android device or compiled APK was used. |
| Existing data | Restored a backup with two hymns, audio, pages, recordings and practice records. Tested queue removal and undo, practice rhythm, a lesson, a submitted take and feedback with disposable profiles. |

## Earlier 2.5 baseline checks

The browser checks used offline Chromium with mobile and desktop viewports and separate, disposable libraries. The standalone HTML opened as a local file. Additional checks used an instrumented copy of the same JavaScript, synthetic audio, a simulated microphone and local test data. None of these test files or library records are in the distribution.

| Check | Observed result |
| --- | --- |
| Local launch | The page started without fetching libraries. The built-in sample played. A blocked database triggered the temporary-storage warning. |
| Mobile layout | Tested widths of 320 and 360 pixels with long Ethiopic titles, plus a 1050-pixel desktop view. The main document fit the viewport. |
| PDF and OCR | Imported a digital PDF and an image. Offline OCR read three lines of clear printed Ethiopic text. The saved second cue moved to page two. Search found the corrected lyrics after editing. |
| Player | Continuous mode played 0–5, 5–10 and 10–12 seconds, then finished. A–B repeat disengaged. The queue advanced without repeat. A periodic progress save was present during playback. |
| Recordings | A take stayed with the starting hymn after switching. An imported take and the two-take comparison played. Changing a title kept the offline file. Replacing the audio switched playback and the earlier recording could be restored. |
| Learning | A hinted transition marked the target phrase difficult. Today resumed at step two after reload. A simulated later review gave the delayed bonus. |
| Course and game | Next stayed on the current course hymn when the following one was locked. Repeated ratings alone gave zero XP. A completed session followed by ratings left one practice event. A challenge and a cosmetic purchase worked. |
| Dates and rhythm | A late UTC timestamp belonged to the next local day in Addis Ababa. Midnight plus 15 minutes saved correctly in settings and the exported daily calendar event. A count-in started playback. A saved rhythm and tempo survived lesson export. |
| Backup and deletion | A full backup restored two hymns with audio, pages and takes, a course, queue order, XP, practice history and a custom pattern in an empty profile. A legacy-format backup imported. A delayed position update did not recreate a trashed hymn. Undo restored the queue. |
| Classroom exchange | A lesson opened with fresh student progress and excluded the teacher's takes. A selected take reached a second library. A mastery grade and timed feedback returned to the submitting library. |
| Simulated Sheets | Failed lyric retrieval retained the remote link, length and practice time on an outgoing edit. Retry retrieved the page. The server script passed simulated pull, update, conflict, sharing opt-in and deletion checks. |
| Source checks | Main JavaScript, service worker and Apps Script syntax passed. Android Java templates, resource XML, project JSON and workflow YAML were parsed. |

## Before deploying to a real library

1. Export your existing library and verify its backup on a separate profile. Keep the original file. For a large library, ensure adequate free space and test the largest PDF and longest recording you actually use.
2. Test on the intended phone. Check microphone access, file downloads, split-screen layout and an interruption while recording. Try a real handwritten or printed source and review every OCR result.
3. After building the Android project, check lock-screen and widget controls, screen-off playback, interruptions, boot recovery, notification permission, the reminder at the selected local time and the refreshed due count. Device scheduling may delay an alarm.
4. On a disposable Sheet, deploy the bundled script, connect two test profiles and confirm a round trip. Test a private Drive file, a failed image transfer, edits on both devices and restoration of a deleted hymn before choosing production settings.
5. If hosting, open the site online, reload after the service worker installs, then test in airplane mode with previously downloaded audio. For iPhone and iPad, test Safari and home-screen launch separately.

The local checks do not establish physical-device behavior, a compiled Android build, GitHub Pages deployment, or live Google service behavior.
