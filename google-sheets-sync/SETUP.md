# Google Sheets sync for Yared 2.8.1

## Fix “Unknown action” on an existing Sheet

Keep using your installed 2.8 app. Update the web app behind its existing address. A new APK or GitHub upload alone cannot change which code is running in your Google account.

1. Open the original Google Sheet on a computer. Choose **Extensions → Apps Script**. Keep a copy of any custom code before replacing it.
2. Replace the complete Yared script in **Code.gs** with the one in **google-sheets-sync**. Use the same project. Avoid leaving a second copy of the old Yared functions. Save.
3. In the function list, select **repairSync** and click **Run**. Review the requested access. This links the web app to the bound spreadsheet by ID. It leaves your rows, existing secret and deployment address unchanged. If there is no Yared key, check that you opened the right project.
4. Choose **Deploy → Manage deployments**, select the web app whose URL matches your existing connection, click the pencil, choose **New version** and click **Deploy**. Saving the script alone leaves the previous deployment active.
5. In **Settings → Google Sheets sync**, tap **Test connection** if available. Confirm the Sheet name, then tap **Sync now**. In 2.8 go straight to **Sync now**. Keep the key and the connection QR private.

### Reading the result

- **Still seeing “Unknown action”** — Check that you updated the deployment ID from the URL saved in Yared. Look for another project file defining an old doPost function. The updated script answers both the current read request and earlier read formats.
- **Check the key** — In the original Sheet, open **Yared Sync → Show app connection info** and compare the key privately. If the menu is missing, reload the Sheet.
- **Run repairSync** — Run it from the original Sheet’s script editor while signed in with the account that owns the deployment. The web app needs the saved spreadsheet ID when there is no active Sheet.
- **Incorrect Sheet name** — Check **Connection** before syncing. Use the web app URL ending in **/exec**. A spreadsheet link and a script editor link serve different purposes.

Version 2.8.1 keeps sync format 25. Existing working 2.5 through 2.8 deployments can stay in place. The current client sends credentials only in request bodies. It can retry an explicitly unsupported read with a different POST format. It never automatically resends a write in response to an error. An incompatible deployment pauses automatic attempts until you check the connection or sync manually.

## First setup

1. Create a dedicated Google Sheet for Yared. Open **Extensions → Apps Script**. Paste **Code.gs** into the new script. The same script can be copied from the app in **Settings → Share the app**.
2. Save and run **setup**. Review permissions for Sheets, Drive and external media retrieval. This script runs under the deploying account.
3. Choose **Deploy → New deployment → Web app**. The current client uses **Execute as me** and **Anyone** access to the endpoint, plus a separate app secret. Only use this option if appropriate for your account and content. If public endpoints are disallowed, use offline backups and lesson files instead.
4. In the Sheet, use **Yared Sync → Show app connection info**. Paste the /exec URL to display a QR code.
5. In **Settings → Google Sheets sync**, scan that code or use **Connection** to enter the URL and secret manually. The QR includes credentials. Keep the QR, code and key private. Share classroom files separately.
6. Use **Test connection** and confirm the Sheet name. Run a small sync before adding a large library. Confirm image and audio access from another connected device. The app checks for the compatible version 25 response before sending changes.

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
