# Optional Google Sheets sync for Yared 2.7

Skip this setup for a local HTML trial. A personal backup is the way to move courses, voice recordings, precise lyric timings, practice history and rewards.

Version 2.7 supports the 2.5 and 2.6 sync formats. If you already deployed the 2.6 script, keep using that deployment. When upgrading an older script, use the included Code.gs to preserve encoded audio links.

## Upgrade an existing Sheet

1. Save a personal backup in Yared and make a copy of the Sheet and any custom script changes.
2. In the original spreadsheet, go to **Extensions → Apps Script**. Replace the Yared script with the supplied **Code.gs** and save.
3. Run **setup** once, reviewing the requested permissions. The script adds missing columns including dueAt, formats and sorts the hymn tabs, and keeps existing IDs.
4. Choose **Deploy → Manage deployments**, edit the deployment, choose **New version**, and deploy. Use the deployment URL ending in /exec. Keep the same URL and secret for devices already connected.
5. Update each device to 2.7. In **Settings → Google Sheets sync** start with **Sync now** and check the result before enabling automatic sync. Old clients should stay disconnected.

## First setup

1. Create a dedicated Google Sheet for Yared. Open **Extensions → Apps Script**. Paste **Code.gs** into the new script. The same script can be copied from the app in **Settings → Share the app**.
2. Save and run **setup**. Review permissions for Sheets, Drive and external media retrieval. This script runs under the deploying account.
3. Choose **Deploy → New deployment → Web app**. The current client uses **Execute as me** and **Anyone** access to the endpoint, plus a separate app secret. Only use this option if appropriate for your account and content. If public endpoints are disallowed, use offline backups and lesson files instead.
4. In the Sheet, use **Yared Sync → Show app connection info**. Paste the /exec URL to display a QR code.
5. In **Settings → Google Sheets sync**, scan that code or use **Connection** to enter the URL and secret manually. The QR includes credentials. Keep the QR, code and key private. Share classroom files separately.
6. Run a small test before adding a large library. Confirm image and audio access from another connected device. The app checks for the compatible version 25 response before sending changes.

## What moves

| Data | Behavior |
| --- | --- |
| Title, category, month, celebration, folder and audio link | Compared with the last sync. Concurrent edits to the same field use update times. |
| Status and review date | Device status wins a simultaneous status change. Individual phrase reviews remain in the personal backup. |
| Practice totals, length and last practice | Higher totals and more recent practice times are retained. A missing local duration keeps the previous Sheet value. |
| Lyric pages and celebration backgrounds | Uploaded to Drive and retrieved through the script. Private files may have blank previews inside the Sheet. Retry failed transfers with Sync now. |
| Local hymn audio | Optional Drive upload up to the in-app limit. Wi-Fi only waits when the network type is unknown. |
| Deletions | Use the deleted checkbox. Deleting a row without marking it can cause a re-upload. Switch away from a playing hymn before accepting its remote deletion. |
| Voice takes, assignments, earned items and private lesson hymns | Kept out of catalog sync. Export a private backup to transfer them. |

The five houses have separate tabs. Other folders appear under Unsorted. Keep each ID unique. Enter one complete lyric image URL per line. New Drive files use the destination folder’s permissions by default. **Allow anyone with a link** explicitly requests link sharing on new uploads. Turning it off leaves earlier permissions unchanged. Check existing permissions in Drive. A connected device or someone with the secret can access data through the script. Keep the deployment and its credentials under your control.
