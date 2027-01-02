/**
 * Yared Hymn Tracker — Google Sheets two-way sync
 * ------------------------------------------------
 * Yared 2.8.1, sync format 25. Compatible with the existing 2.8 app.
 * For an existing Sheet, replace the old Yared Code.gs in the same project.
 * Save, select repairSync and run it once. Approve any necessary access.
 * Deploy → Manage deployments → edit the current web app → New version → Deploy.
 * Keep your current /exec address and key. No reset or data import is needed.
 * Only for a NEW Sheet, run setup and deploy a new web app.
 *
 * Columns can be reordered or added to — the script finds them by header name.
 * To delete a hymn from the sheet side, tick its "deleted" box (don't delete
 * the row; a missing row is simply re-added from the phone on the next sync).
 */

const HOUSES = ['ንባብ ቤት','ዜማ ቤት','ቅዳሴ ቤት','አቋቋም ቤት','ትርጓሜ ቤት'];
const UNSORTED = 'Unsorted';
const LEGACY_SHEET = 'Hymns';           // single tab used before the houses existed — renamed to Unsorted
const CEL_SHEET_NAME = 'Celebrations';
const CEL_HEADERS = ['celebration','imageLink','preview','updatedAt'];
const FOLDER_NAME = 'Yared Hymn Tracker Lyrics';
const HEADERS = ['id','title','folder','category','month','celebration','audioLink','status',
                 'length','practiceCount','lastPracticed','lyricImageLinks','lyricPreview',
                 'updatedAt','deleted','dueAt'];
const STATUS_LABELS = ['New','Needs Practice','Learning','Well Memorized'];
const MONTHS = ['Meskerem','Tikimt','Hidar','Tahsas','Tir','Yekatit','Megabit','Miazia','Ginbot','Sene','Hamle','Nehase','Pagume'];
// Columns the script maintains itself — editing them does not count as a sheet edit.
const SYSTEM_COLS = ['id','lyricPreview','updatedAt','length','lastPracticed','dueAt'];
const TEXT_COLS = ['id','title','folder','category','celebration','length','audioLink'];

/* ---------------- menu & setup ---------------- */

function onOpen(){
  SpreadsheetApp.getUi().createMenu('Yared Sync')
    .addItem('Connect this Sheet to sync', 'repairSync')
    .addItem('Set up / repair layout', 'setup')
    .addItem('Show app connection info', 'showInfo')
    .addItem('Refresh lyric previews', 'refreshPreviews')
    .addToUi();
}

function setup(){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  bindYaredSheet_(ss);
  // one tab per house, then Unsorted, then Celebrations — in that order
  const order = HOUSES.concat([UNSORTED]);
  order.forEach((name, i) => {
    const sh = getTab_(name);
    formatHymnTab_(sh);
    ss.setActiveSheet(sh);
    ss.moveActiveSheet(i + 1);
  });
  const cel = getCelSheet_();
  ss.setActiveSheet(cel); ss.moveActiveSheet(order.length + 1);
  // drop an empty default "Sheet1"
  ss.getSheets().forEach(sh => {
    if(/^(Sheet|Feuille|Hoja|Tabelle)\s?1$/i.test(sh.getName()) && sh.getLastRow() === 0 && sh.getLastColumn() === 0){
      try{ ss.deleteSheet(sh); }catch(e){}
    }
  });
  // tidy every tab: rows packed from row 2 and sorted by folder, then title
  const tabs = loadTabs_(true);
  Object.keys(tabs).forEach(n => writeTab_(tabs[n]));
  ss.setActiveSheet(getTab_(HOUSES[0]));
  getFolder_();
  getSecret_();
  refreshPreviews();
  showInfo();
}

function formatHymnTab_(sheet){
  const map = headerMap_(sheet);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, sheet.getLastColumn()).setFontWeight('bold').setBackground('#2b2118').setFontColor('#f3e9d2');
  const maxRows = sheet.getMaxRows();
  if(maxRows > 1){
    sheet.getRange(2, map.status + 1, maxRows - 1, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(STATUS_LABELS, true).setAllowInvalid(true).build());
    sheet.getRange(2, map.month + 1, maxRows - 1, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(MONTHS, true).setAllowInvalid(true).build());
    sheet.getRange(2, map.updatedAt + 1, maxRows - 1, 1).setNumberFormat('yyyy-mm-dd hh:mm');
    sheet.getRange(2, map.lastPracticed + 1, maxRows - 1, 1).setNumberFormat('yyyy-mm-dd hh:mm');
    sheet.getRange(2, map.lyricImageLinks + 1, maxRows - 1, 1).setWrap(true);
    TEXT_COLS.forEach(f => sheet.getRange(2, map[f] + 1, maxRows - 1, 1).setNumberFormat('@'));
  }
  sheet.setColumnWidth(map.id + 1, 90);
  sheet.setColumnWidth(map.title + 1, 220);
  sheet.setColumnWidth(map.folder + 1, 240);
  sheet.setColumnWidth(map.lyricPreview + 1, 160);
  sheet.setColumnWidth(map.lyricImageLinks + 1, 240);
}

function showInfo(){
  const props = PropertiesService.getScriptProperties();
  let url = props.getProperty('WEB_APP_URL') || '';
  if(!url){
    try{
      const u = ScriptApp.getService().getUrl() || '';
      if(/\/exec$/.test(u)) url = u;
    }catch(e){}
  }
  const t = HtmlService.createHtmlOutput(
    '<div style="font-family:sans-serif;font-size:14px;line-height:1.45">' +
    '<p style="margin:0 0 6px"><b>1.</b> Web app URL (from Deploy &gt; Manage deployments, ends in <code>/exec</code>):</p>' +
    '<input id="url" style="width:100%;box-sizing:border-box;padding:7px;font-size:13px" placeholder="https://script.google.com/macros/s/.../exec" value="' + url.replace(/"/g,'') + '">' +
    '<p style="margin:10px 0 4px"><b>2.</b> In the app: Settings &rarr; Google Sheets sync &rarr; <b>Scan QR</b></p>' +
    '<div id="qr" style="text-align:center;margin:8px 0;min-height:40px"></div>' +
    '<p id="hint" style="color:#a33;font-size:12.5px;margin:4px 0"></p>' +
    '<p style="margin:6px 0;font-size:12.5px;color:#555">Or type it in: secret key <code style="font-size:14px;color:#000">' + getSecret_() + '</code></p>' +
    '<p style="margin:6px 0 0;font-size:12px;color:#777">This QR contains your secret key &mdash; only scan it with your own devices. Lyric images are stored in the Drive folder "' + FOLDER_NAME + '".</p>' +
    '</div>' +
    '<script>' + QR_LIB + '</' + 'script>' +
    '<script>' +
    'var SECRET=' + JSON.stringify(getSecret_()) + ';' +
    'function draw(){var u=document.getElementById("url").value.trim();var h=document.getElementById("hint");var box=document.getElementById("qr");' +
    'if(u.indexOf("https://script.google.com/")!==0||u.slice(-5)!=="/exec"){box.innerHTML="";h.textContent=u?"That doesn\u2019t look like a web app URL (it should end in /exec).":"Paste the web app URL above to show the QR code.";return;}' +
    'h.textContent="";var q=qrcode(0,"M");q.addData("YARED1|"+u+"|"+SECRET);q.make();box.innerHTML=q.createSvgTag({cellSize:5,margin:3});' +
    'google.script.run.saveWebAppUrl(u);}' +
    'document.getElementById("url").addEventListener("input",draw);draw();' +
    '</' + 'script>'
  ).setWidth(420).setHeight(560);
  SpreadsheetApp.getUi().showModalDialog(t, 'Yared Sync — connect the app');
}

function saveWebAppUrl(url){
  if(/^https:\/\/script\.google\.com\/.+\/exec$/.test(String(url)))
    PropertiesService.getScriptProperties().setProperty('WEB_APP_URL', String(url));
}


/* ---------------- simple trigger: stamp manual edits ---------------- */

function onEdit(e){
  try{
    const sheet = e.range.getSheet();
    if(sheet.getName() === CEL_SHEET_NAME){ celOnEdit_(sheet, e.range); return; }
    if(!isHymnTab_(sheet.getName())) return;
    const r0 = e.range.getRow(), nRows = e.range.getNumRows();
    if(r0 + nRows - 1 < 2) return;
    const map = headerMap_(sheet);
    const c0 = e.range.getColumn(), nCols = e.range.getNumColumns();
    let meaningful = false;
    for(let c = c0; c < c0 + nCols; c++){
      const name = Object.keys(map).find(k => map[k] === c - 1);
      if(name && SYSTEM_COLS.indexOf(name) === -1) meaningful = true;
    }
    if(!meaningful) return;
    const start = Math.max(2, r0), end = r0 + nRows - 1;
    const width = sheet.getLastColumn();
    const vals = sheet.getRange(start, 1, end - start + 1, width).getValues();
    const now = new Date();
    for(let i = 0; i < vals.length; i++){
      const row = vals[i];
      const title = String(row[map.title] || '').trim();
      if(!title) continue;
      if(!row[map.id]) sheet.getRange(start + i, map.id + 1).setValue(newId_());
      if(map.dueAt!==undefined && map.status>=c0-1 && map.status<c0-1+nCols){
        const days = [0,1,4,14][STATUS_LABELS.indexOf(str_(row[map.status]))] || 0;
        const then = new Date(now); then.setDate(then.getDate()+days);
        sheet.getRange(start+i,map.dueAt+1).setValue(days ? then.getTime() : 0);
      }
      sheet.getRange(start + i, map.updatedAt + 1).setValue(now);
      setPreview_(sheet, map, start + i, String(row[map.lyricImageLinks] || ''));
    }
  }catch(err){ /* never block the user's edit */ }
}

/* ---------------- web app endpoints ---------------- */


const YARED_BUILD_ = '2.8.1';
const YARED_PROTOCOL_ = 25;
const READS_ = ['ping','pull','image','audio'];

// Run this in the bound editor for an existing Sheet. Keep the key, URL and all rows.
function repairSync(){
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if(!ss)throw Error('Open the original Sheet and use Extensions → Apps Script to run repairSync.');
  const props = PropertiesService.getScriptProperties();
  if(!props.getProperty('SECRET'))throw Error('No Yared key in this project. Check that you opened the original Sheet. For a brand new Sheet run setup.');
  bindYaredSheet_(ss);
  console.log('Yared now uses '+ss.getName()+'. Update the existing web app deployment to a new version.');
}

let boundYaredSheet_ = null;
function bindYaredSheet_(ss){
  if(!ss)throw Error('Run this function from the Sheet’s Apps Script editor.');
  const props = PropertiesService.getScriptProperties();
  props.setProperty('YARED_SPREADSHEET_ID',ss.getId());
  boundYaredSheet_=ss;
}
function yaredSheet_(){
  if(boundYaredSheet_)return boundYaredSheet_;
  const id=PropertiesService.getScriptProperties().getProperty('YARED_SPREADSHEET_ID');
  if(id){
    try{boundYaredSheet_=SpreadsheetApp.openById(id)}
    catch(err){throw Error('Cannot open the linked Sheet. Run repairSync in its Apps Script editor and authorize access.')}
  }else{
    try{boundYaredSheet_=SpreadsheetApp.getActiveSpreadsheet()}catch(err){}
  }
  if(!boundYaredSheet_)throw Error('Run repairSync once in the original Sheet’s Apps Script editor, then retry.');
  return boundYaredSheet_;
}

function readYared_(p){
  if(p.action==='ping'){
    const ss=yaredSheet_(), sheets=existingHymnTabs_();
    const count=sheets.reduce((n,sh)=>n+Math.max(0,sh.getLastRow()-1),0);
    const url=ss.getUrl()+(sheets.length?'#gid='+sheets[0].getSheetId():'');
    return {ok:true,app:'Yared',build:YARED_BUILD_,version:YARED_PROTOCOL_,spreadsheet:ss.getName(),
      tabs:sheets.map(sh=>sh.getName()),url,hymnRows:count};
  }
  if(p.action==='pull')return pull_();
  if(p.action==='image')return image_(p.id,p.url);
  if(p.action==='audio')return audio_(p.url);
  return unsupportedYared_();
}
function unsupportedYared_(){
  return {ok:false,code:'UNSUPPORTED_ACTION',build:YARED_BUILD_,error:'Unsupported Yared request. Check the app and its web app deployment.'};
}
function handleYared_(body,readOnly){
  if(!body||typeof body!=='object'||Array.isArray(body))return {ok:false,error:'Invalid Yared request.'};
  const secret=PropertiesService.getScriptProperties().getProperty('SECRET');
  if(!secret)return {ok:false,code:'SETUP_REQUIRED',error:'Check the original Apps Script project. Run setup for a new Sheet.'};
  if(body.secret!==secret)return {ok:false,code:'WRONG_SECRET',error:'Wrong secret key'};
  // Old clients use GET. Current clients use a POST with a nested read command.
  // Only the outer request can select a write action or supply credentials.
  const nested=body.action==='read';
  const read=readOnly||nested||READS_.includes(body.action);
  const request=nested?body.params:body;
  if(read&&(!request||!READS_.includes(request.action)))return unsupportedYared_();
  if(!read&&!['upsert','uploadImage','uploadAudio','delete','celebrations'].includes(body.action))return unsupportedYared_();
  if(read&&request.action!=='pull')return readYared_(request);
  // A pull can fill in a missing ID, so serialize it alongside updates.
  const lock=LockService.getScriptLock();
  if(!lock.tryLock(30000))return {ok:false,code:'BUSY',error:'Another sync is running. Try again shortly.'};
  try{
    if(read)return readYared_(request);
    if(body.action==='uploadImage'||body.action==='uploadAudio')return uploadImage_(body);
    if(body.action==='delete'&&Array.isArray(body.ids))return markDeleted_(body.ids);
    if(body.action==='upsert'&&Array.isArray(body.rows))return upsert_(body.rows);
    if(body.action==='celebrations'&&Array.isArray(body.rows))return upsertCel_(body.rows);
    return {ok:false,error:'Missing rows or IDs. Check the Yared app version.'};
  }finally{
    try{SpreadsheetApp.flush()}finally{lock.releaseLock()}
  }
}
function yaredReply_(body,readOnly){
  try{return json_(handleYared_(body,readOnly))}
  catch(err){return json_({ok:false,error:String(err&&err.message||err)})}
}
function doGet(e){
  return yaredReply_((e&&e.parameter)||{},true);
}
function doPost(e){
  let body;
  try{body=JSON.parse(e.postData.contents)}
  catch(err){return json_({ok:false,error:'Bad request'})}
  return yaredReply_(body,false);
}


/* ---------------- hymn tabs (one per house + Unsorted) ---------------- */

function isHymnTab_(name){ return HOUSES.indexOf(name) > -1 || name === UNSORTED || name === LEGACY_SHEET; }
function houseOfTab_(name){ return HOUSES.indexOf(name) > -1 ? name : ''; }
function tabForHouse_(house){ return HOUSES.indexOf(house) > -1 ? house : UNSORTED; }

// Returns the tab, creating it (with headers) if needed; adds any missing columns at the end.
function getTab_(name){
  const ss = yaredSheet_();
  let sh = ss.getSheetByName(name);
  if(!sh && name === UNSORTED){
    const legacy = ss.getSheetByName(LEGACY_SHEET);
    if(legacy){ legacy.setName(UNSORTED); sh = legacy; }
  }
  if(!sh) sh = ss.insertSheet(name);
  const lastCol = Math.max(sh.getLastColumn(), 1);
  const existing = sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String);
  if(existing.every(x => !x)){
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#2b2118').setFontColor('#f3e9d2');
    sh.setFrozenRows(1);
  } else {
    const missing = HEADERS.filter(h => existing.indexOf(h) === -1);
    if(missing.length) sh.getRange(1, existing.length + 1, 1, missing.length).setValues([missing]);
  }
  return sh;
}
function existingHymnTabs_(){
  const ss = yaredSheet_();
  return HOUSES.concat([UNSORTED, LEGACY_SHEET]).map(n => ss.getSheetByName(n)).filter(Boolean);
}

// Reads every hymn tab into {name: {sheet, headers, rows:[{header:value}], oldLen}}.
function loadTabs_(createAll){
  const out = {};
  const sheets = createAll ? HOUSES.concat([UNSORTED]).map(getTab_) : existingHymnTabs_().map(sh => getTab_(sh.getName()));
  sheets.forEach(sh => {
    const name = sh.getName();
    if(out[name]) return;
    const headers = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(x => String(x).trim());
    const last = sh.getLastRow();
    const rows = [];
    if(last >= 2){
      const vals = sh.getRange(2, 1, last - 1, headers.length).getValues();
      vals.forEach(v => {
        const o = {};
        headers.forEach((h, i) => { if(h) o[h] = v[i]; });
        if(String(o.id || '').trim() || String(o.title || '').trim()) rows.push(o);
      });
    }
    out[name] = {sheet:sh, headers, rows, oldLen:Math.max(0, last - 1), dirty:false};
  });
  return out;
}

function folderSortKey_(o){ return String(o.folder || '') + '\u0000' + String(o.title || ''); }

// Writes one tab back: rows packed from row 2, sorted by folder then title, leftovers cleared.
function writeTab_(tab){
  const sh = tab.sheet, headers = tab.headers;
  tab.rows.sort((a, b) => folderSortKey_(a).localeCompare(folderSortKey_(b), undefined, {numeric:true, sensitivity:'base'}));
  const n = tab.rows.length;
  if(tab.oldLen > n){
    const leftover = sh.getRange(2 + n, 1, tab.oldLen - n, headers.length);
    leftover.removeCheckboxes();
    leftover.clearContent();
  }
  if(!n) return;
  const map = {}; headers.forEach((h, i) => { if(h && map[h] === undefined) map[h] = i; });
  TEXT_COLS.forEach(f => { if(map[f] !== undefined) sh.getRange(2, map[f] + 1, n, 1).setNumberFormat('@'); });
  const vals = tab.rows.map(o => headers.map(h => {
    if(h === 'lyricPreview') return previewFormula_(splitLinks_(o.lyricImageLinks)[0]) || '';
    if(h === 'deleted') return o.deleted === true || String(o.deleted).toUpperCase() === 'TRUE';
    const v = o[h];
    if(typeof v==='string' && v.startsWith('='))return "'"+v;
    return v === undefined || v === null ? '' : v;
  }));
  if(map.deleted !== undefined) sh.getRange(2, map.deleted + 1, n, 1).insertCheckboxes();
  sh.getRange(2, 1, n, headers.length).setValues(vals);
  if(map.updatedAt !== undefined) sh.getRange(2, map.updatedAt + 1, n, 1).setNumberFormat('yyyy-mm-dd hh:mm');
  if(map.lastPracticed !== undefined) sh.getRange(2, map.lastPracticed + 1, n, 1).setNumberFormat('yyyy-mm-dd hh:mm');
  if(map.lyricImageLinks !== undefined) sh.getRange(2, map.lyricImageLinks + 1, n, 1).setWrap(true);
  tab.rows.forEach((o, i) => { if(splitLinks_(o.lyricImageLinks)[0] && sh.getRowHeight(i + 2) < 90) sh.setRowHeight(i + 2, 110); });
  // rows marked deleted are shown greyed out (one call for the whole block)
  sh.getRange(2, 1, n, headers.length).setFontColors(tab.rows.map(o => {
    const del = o.deleted === true || String(o.deleted).toUpperCase() === 'TRUE';
    return headers.map(() => del ? '#aaaaaa' : null);
  }));
}

/* ---------------- actions ---------------- */

function pull_(){
  const tabs = loadTabs_(false);
  const rows = [];
  const now = new Date();
  Object.keys(tabs).forEach(name => {
    const tab = tabs[name];
    tab.rows.forEach(o => {
      const title = str_(o.title);
      if(!title) return;
      if(!str_(o.id)){ o.id = newId_(); o.updatedAt = now; tab.dirty = true; } // typed or pasted without the edit trigger
      rows.push({
        id: str_(o.id),
        title: title,
        house: houseOfTab_(name),
        folder: str_(o.folder),
        category: str_(o.category),
        month: str_(o.month),
        celebration: str_(o.celebration),
        audioLink: str_(o.audioLink),
        status: str_(o.status),
        practiceCount: Number(o.practiceCount) || 0,
        length: str_(o.length),
        lastPracticed: toMs_(o.lastPracticed),dueAt:toMs_(o.dueAt),
        lyricImageLinks: splitLinks_(o.lyricImageLinks),
        updatedAt: toMs_(o.updatedAt),
        deleted: o.deleted === true || String(o.deleted).toUpperCase() === 'TRUE'
      });
    });
    if(tab.dirty) writeTab_(tab);
  });
  const first = yaredSheet_().getSheetByName(HOUSES[0]) || existingHymnTabs_()[0];
  const spreadsheetUrl = yaredSheet_().getUrl() + (first ? '#gid=' + first.getSheetId() : '');
  return {ok:true, version:YARED_PROTOCOL_, build:YARED_BUILD_, rows, spreadsheetUrl, celebrations:pullCel_()};
}

// Rows carry house + folder; a hymn whose house changed moves to that house's tab.
function upsert_(rows){
  const tabs = loadTabs_(false);
  const where = {};
  Object.keys(tabs).forEach(name => tabs[name].rows.forEach((o, i) => { if(str_(o.id)) where[str_(o.id)] = {name, o}; }));
  let added = 0, updated = 0, moved = 0;
  const fields = ['title','folder','category','month','celebration','audioLink','status','length','practiceCount'];
  rows.forEach(r => {
    if(!r || !r.id) return;
    const target = tabForHouse_(r.house);
    if(!tabs[target]){
      const sh = getTab_(target); formatHymnTab_(sh);
      tabs[target] = {sheet:sh, headers:sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(x => String(x).trim()), rows:[], oldLen:0};
    }
    let hit = where[r.id], o;
    if(hit){
      if(r.baseVersion!==undefined && toMs_(hit.o.updatedAt)!==Number(r.baseVersion))throw Error('Sheet changed during sync. Run sync again.');
      o = hit.o; updated++;
      if(hit.name !== target){
        tabs[hit.name].rows = tabs[hit.name].rows.filter(x => x !== o);
        tabs[hit.name].dirty = true;
        tabs[target].rows.push(o);
        where[r.id] = {name:target, o};
        moved++;
      }
    } else {
      o = {id:r.id, deleted:false};
      tabs[target].rows.push(o);
      where[r.id] = {name:target, o};
      added++;
    }
    fields.forEach(f => { if(r[f] !== undefined) o[f] = r[f]; });
    if(r.lastPracticed && +r.lastPracticed>=toMs_(o.lastPracticed)) o.lastPracticed=new Date(+r.lastPracticed);
    if(r.dueAt!==undefined)o.dueAt=Number(r.dueAt)||0;
    if(r.lyricImageLinks !== undefined) o.lyricImageLinks = (r.lyricImageLinks || []).join('\n');
    o.updatedAt = new Date();
    tabs[target].dirty = true;
  });
  Object.keys(tabs).forEach(n => { if(tabs[n].dirty) writeTab_(tabs[n]); });
  return {ok:true, added, updated, moved};
}

function markDeleted_(ids){
  if(!ids.length) return {ok:true, deleted:0};
  const want = {}; ids.forEach(x => want[x] = true);
  const tabs = loadTabs_(false);
  let n = 0;
  const now = new Date();
  Object.keys(tabs).forEach(name => {
    tabs[name].rows.forEach(o => {
      if(want[str_(o.id)]){ o.deleted = true; o.updatedAt = now; tabs[name].dirty = true; n++; }
    });
    if(tabs[name].dirty) writeTab_(tabs[name]);
  });
  return {ok:true, deleted:n};
}

function refreshPreviews(){
  existingHymnTabs_().forEach(sheet => {
    const map = headerMap_(sheet);
    const last = sheet.getLastRow();
    if(last < 2 || map.lyricImageLinks === undefined) return;
    const vals = sheet.getRange(2, map.lyricImageLinks + 1, last - 1, 1).getValues();
    vals.forEach((v, i) => setPreview_(sheet, map, i + 2, String(v[0] || '')));
  });
}

// Lyric images (and, when switched on in the app, audio files) go into Drive
// folders that mirror the hymn's house/folder path.
function uploadImage_(b){
  if(!b.data) return {ok:false, error:'No image data'};
  const bytes = Utilities.base64Decode(b.data);
  const blob = Utilities.newBlob(bytes, b.mime || 'image/jpeg', b.name || ('lyric-' + Date.now() + '.jpg'));
  let folder = getFolder_();
  (Array.isArray(b.folderPath) ? b.folderPath : []).slice(0, 12).forEach(part => {
    const name = String(part || '').replace(/[\/\\]/g, '-').trim();
    if(!name) return;
    const it = folder.getFoldersByName(name);
    folder = it.hasNext() ? it.next() : folder.createFolder(name);
  });
  const file = folder.createFile(blob);
  if(b.linkAccess===true)try{ file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); }catch(e){ /* org policy may forbid; links still work for you */ }
  return {ok:true, id:file.getId(), link:'https://drive.google.com/file/d/' + file.getId() + '/view'};
}

function image_(id, url){
  let blob;
  if(id){
    blob = DriveApp.getFileById(id).getBlob();
  } else if(url){
    const res = UrlFetchApp.fetch(url, {followRedirects:true, muteHttpExceptions:true});
    if(res.getResponseCode() >= 400) return {ok:false, error:'Could not fetch image (' + res.getResponseCode() + ')'};
    blob = res.getBlob();
  } else {
    return {ok:false, error:'No image id or url'};
  }
  return {ok:true, mime:blob.getContentType() || 'image/jpeg', data:Utilities.base64Encode(blob.getBytes())};
}

// Fetches an audio link on Google's side for the web app, which the browser itself isn't
// allowed to read (most sites don't send CORS headers). Drive links you own are read directly.
function audio_(url){
  if(!url || !/^https?:\/\//i.test(url)) return {ok:false, error:'No audio link'};
  url = String(url).trim().replace(/ /g, '%20');
  let blob = null;
  const id = driveId_(url);
  if(id){
    try{ blob = DriveApp.getFileById(id).getBlob(); }catch(e){ url = 'https://drive.google.com/uc?export=download&id=' + id; }
  }
  if(!blob){
    const res = UrlFetchApp.fetch(url, {escaping:false, followRedirects:true, muteHttpExceptions:true, headers:{Accept:'audio/*, application/octet-stream, */*'}});
    if(res.getResponseCode() >= 400) return {ok:false, error:'The site answered HTTP ' + res.getResponseCode()};
    blob = res.getBlob();
  }
  const type = blob.getContentType() || '';
  if(/text\/html/i.test(type)) return {ok:false, error:'That link opens a web page, not an audio file'};
  const bytes = blob.getBytes();
  if(bytes.length > 45 * 1024 * 1024) return {ok:false, error:'Audio is too large to pass through the sheet (over 45 MB)'};
  return {ok:true, mime:type || 'audio/mpeg', data:Utilities.base64Encode(bytes)};
}


/* ---------------- celebration background pictures ---------------- */
// Tab "Celebrations": one row per celebration with a picture link (Drive or any image URL).
// A blank imageLink with a newer updatedAt means the picture was removed.

function getCelSheet_(){
  const ss = yaredSheet_();
  let sh = ss.getSheetByName(CEL_SHEET_NAME);
  if(!sh){
    sh = ss.insertSheet(CEL_SHEET_NAME);
    sh.getRange(1, 1, 1, CEL_HEADERS.length).setValues([CEL_HEADERS])
      .setFontWeight('bold').setBackground('#2b2118').setFontColor('#f3e9d2');
    sh.setFrozenRows(1);
    sh.setColumnWidth(1, 200); sh.setColumnWidth(2, 260); sh.setColumnWidth(3, 140);
    sh.getRange(2, 4, sh.getMaxRows() - 1, 1).setNumberFormat('yyyy-mm-dd hh:mm');
    sh.getRange(2, 1, sh.getMaxRows() - 1, 2).setNumberFormat('@');
  }
  return sh;
}
function celKey_(name){ return String(name || '').trim().toLowerCase(); }
function pullCel_(){
  const sh = getCelSheet_();
  const last = sh.getLastRow();
  if(last < 2) return [];
  return sh.getRange(2, 1, last - 1, 4).getValues()
    .filter(r => String(r[0]).trim())
    .map(r => ({name:String(r[0]).trim(), link:splitLinks_(r[1])[0] || '', updatedAt:toMs_(r[3])}));
}
function upsertCel_(rows){
  const sh = getCelSheet_();
  const last = sh.getLastRow();
  const vals = last >= 2 ? sh.getRange(2, 1, last - 1, 4).getValues() : [];
  const index = {};
  vals.forEach((r, i) => { const k = celKey_(r[0]); if(k) index[k] = i; });
  rows.forEach(r => {
    const k = celKey_(r.name); if(!k) return;
    let i = index[k];
    if(i === undefined){ vals.push([r.name, '', '', '']); i = vals.length - 1; index[k] = i; }
    vals[i][0] = r.name;
    vals[i][1] = r.link || '';
    vals[i][2] = previewFormula_(r.link || '');
    vals[i][3] = r.updatedAt ? new Date(r.updatedAt) : new Date();
  });
  if(vals.length){
    sh.getRange(2, 1, vals.length, 2).setNumberFormat('@');
    sh.getRange(2, 1, vals.length, 4).setValues(vals);
    for(let r = 0; r < vals.length; r++) if(vals[r][1] && sh.getRowHeight(r + 2) < 90) sh.setRowHeight(r + 2, 110);
  }
  return {ok:true, count:rows.length};
}
function celOnEdit_(sh, range){
  const r0 = Math.max(2, range.getRow()), r1 = range.getRow() + range.getNumRows() - 1;
  if(r1 < 2) return;
  if(range.getColumn() > 2) return; // only name / link edits count
  const now = new Date();
  for(let r = r0; r <= r1; r++){
    const name = String(sh.getRange(r, 1).getValue()).trim();
    if(!name) continue;
    const link = splitLinks_(sh.getRange(r, 2).getValue())[0] || '';
    const f = previewFormula_(link);
    if(f) sh.getRange(r, 3).setFormula(f); else sh.getRange(r, 3).setValue('');
    sh.getRange(r, 4).setValue(now);
    if(link && sh.getRowHeight(r) < 90) sh.setRowHeight(r, 110);
  }
}

/* ---------------- helpers ---------------- */




function headerMap_(sheet){
  const hdr = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(x => String(x).trim());
  const map = {};
  hdr.forEach((h, i) => { if(h && map[h] === undefined) map[h] = i; });
  return map;
}

function getFolder_(){
  const it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}

function getSecret_(){
  const props = PropertiesService.getScriptProperties();
  let s = props.getProperty('SECRET');
  if(!s){
    s = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
    props.setProperty('SECRET', s);
  }
  return s;
}

function setPreview_(sheet, map, row, linksText){
  const first = splitLinks_(linksText)[0];
  const f = previewFormula_(first);
  if(f) sheet.getRange(row, map.lyricPreview + 1).setFormula(f); else sheet.getRange(row, map.lyricPreview + 1).setValue('');
  if(first && sheet.getRowHeight(row) < 90) sheet.setRowHeight(row, 110);
}

function previewFormula_(link){
  if(!link) return '';
  const id = driveId_(link);
  const src = id ? 'https://drive.google.com/thumbnail?id=' + id + '&sz=w400' : link;
  return '=IFERROR(IMAGE("' + src.replace(/"/g, '') + '"),"")';
}

function driveId_(link){
  const m = String(link).match(/\/d\/([a-zA-Z0-9_-]{20,})/) || String(link).match(/[?&]id=([a-zA-Z0-9_-]{20,})/);
  return m ? m[1] : '';
}

function splitLinks_(v){
  return String(v || '').split(/[\s,]+/).map(s => s.trim()).filter(s => /^https?:\/\//i.test(s));
}

function str_(v){ return v === null || v === undefined ? '' : String(v).trim(); }
function toMs_(v){ return v instanceof Date ? v.getTime() : (Number(v) || 0); }
function newId_(){ return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function json_(obj){ return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

/* QR code generator (qrcode-generator by Kazuhiko Arase, MIT licence) — used only to draw the
   connection QR in the dialog above, entirely inside your browser. */
const QR_LIB = "var qrcode=function(){var t=function(t,r){var e=t,n=g[r],o=null,i=0,a=null,u=[],f={},c=function(t,r){o=function(t){for(var r=new Array(t),e=0;e<t;e+=1){r[e]=new Array(t);for(var n=0;n<t;n+=1)r[e][n]=null}return r}(i=4*e+17),l(0,0),l(i-7,0),l(0,i-7),s(),h(),d(t,r),e>=7&&v(t),null==a&&(a=p(e,n,u)),w(a,r)},l=function(t,r){for(var e=-1;e<=7;e+=1)if(!(t+e<=-1||i<=t+e))for(var n=-1;n<=7;n+=1)r+n<=-1||i<=r+n||(o[t+e][r+n]=0<=e&&e<=6&&(0==n||6==n)||0<=n&&n<=6&&(0==e||6==e)||2<=e&&e<=4&&2<=n&&n<=4)},h=function(){for(var t=8;t<i-8;t+=1)null==o[t][6]&&(o[t][6]=t%2==0);for(var r=8;r<i-8;r+=1)null==o[6][r]&&(o[6][r]=r%2==0)},s=function(){for(var t=B.getPatternPosition(e),r=0;r<t.length;r+=1)for(var n=0;n<t.length;n+=1){var i=t[r],a=t[n];if(null==o[i][a])for(var u=-2;u<=2;u+=1)for(var f=-2;f<=2;f+=1)o[i+u][a+f]=-2==u||2==u||-2==f||2==f||0==u&&0==f}},v=function(t){for(var r=B.getBCHTypeNumber(e),n=0;n<18;n+=1){var a=!t&&1==(r>>n&1);o[Math.floor(n/3)][n%3+i-8-3]=a}for(n=0;n<18;n+=1){a=!t&&1==(r>>n&1);o[n%3+i-8-3][Math.floor(n/3)]=a}},d=function(t,r){for(var e=n<<3|r,a=B.getBCHTypeInfo(e),u=0;u<15;u+=1){var f=!t&&1==(a>>u&1);u<6?o[u][8]=f:u<8?o[u+1][8]=f:o[i-15+u][8]=f}for(u=0;u<15;u+=1){f=!t&&1==(a>>u&1);u<8?o[8][i-u-1]=f:u<9?o[8][15-u-1+1]=f:o[8][15-u-1]=f}o[i-8][8]=!t},w=function(t,r){for(var e=-1,n=i-1,a=7,u=0,f=B.getMaskFunction(r),c=i-1;c>0;c-=2)for(6==c&&(c-=1);;){for(var g=0;g<2;g+=1)if(null==o[n][c-g]){var l=!1;u<t.length&&(l=1==(t[u]>>>a&1)),f(n,c-g)&&(l=!l),o[n][c-g]=l,-1==(a-=1)&&(u+=1,a=7)}if((n+=e)<0||i<=n){n-=e,e=-e;break}}},p=function(t,r,e){for(var n=A.getRSBlocks(t,r),o=b(),i=0;i<e.length;i+=1){var a=e[i];o.put(a.getMode(),4),o.put(a.getLength(),B.getLengthInBits(a.getMode(),t)),a.write(o)}var u=0;for(i=0;i<n.length;i+=1)u+=n[i].dataCount;if(o.getLengthInBits()>8*u)throw\"code length overflow. (\"+o.getLengthInBits()+\">\"+8*u+\")\";for(o.getLengthInBits()+4<=8*u&&o.put(0,4);o.getLengthInBits()%8!=0;)o.putBit(!1);for(;!(o.getLengthInBits()>=8*u||(o.put(236,8),o.getLengthInBits()>=8*u));)o.put(17,8);return function(t,r){for(var e=0,n=0,o=0,i=new Array(r.length),a=new Array(r.length),u=0;u<r.length;u+=1){var f=r[u].dataCount,c=r[u].totalCount-f;n=Math.max(n,f),o=Math.max(o,c),i[u]=new Array(f);for(var g=0;g<i[u].length;g+=1)i[u][g]=255&t.getBuffer()[g+e];e+=f;var l=B.getErrorCorrectPolynomial(c),h=k(i[u],l.getLength()-1).mod(l);for(a[u]=new Array(l.getLength()-1),g=0;g<a[u].length;g+=1){var s=g+h.getLength()-a[u].length;a[u][g]=s>=0?h.getAt(s):0}}var v=0;for(g=0;g<r.length;g+=1)v+=r[g].totalCount;var d=new Array(v),w=0;for(g=0;g<n;g+=1)for(u=0;u<r.length;u+=1)g<i[u].length&&(d[w]=i[u][g],w+=1);for(g=0;g<o;g+=1)for(u=0;u<r.length;u+=1)g<a[u].length&&(d[w]=a[u][g],w+=1);return d}(o,n)};f.addData=function(t,r){var e=null;switch(r=r||\"Byte\"){case\"Numeric\":e=M(t);break;case\"Alphanumeric\":e=x(t);break;case\"Byte\":e=m(t);break;case\"Kanji\":e=L(t);break;default:throw\"mode:\"+r}u.push(e),a=null},f.isDark=function(t,r){if(t<0||i<=t||r<0||i<=r)throw t+\",\"+r;return o[t][r]},f.getModuleCount=function(){return i},f.make=function(){if(e<1){for(var t=1;t<40;t++){for(var r=A.getRSBlocks(t,n),o=b(),i=0;i<u.length;i++){var a=u[i];o.put(a.getMode(),4),o.put(a.getLength(),B.getLengthInBits(a.getMode(),t)),a.write(o)}var g=0;for(i=0;i<r.length;i++)g+=r[i].dataCount;if(o.getLengthInBits()<=8*g)break}e=t}c(!1,function(){for(var t=0,r=0,e=0;e<8;e+=1){c(!0,e);var n=B.getLostPoint(f);(0==e||t>n)&&(t=n,r=e)}return r}())},f.createTableTag=function(t,r){t=t||2;var e=\"\";e+='<table style=\"',e+=\" border-width: 0px; border-style: none;\",e+=\" border-collapse: collapse;\",e+=\" padding: 0px; margin: \"+(r=void 0===r?4*t:r)+\"px;\",e+='\">',e+=\"<tbody>\";for(var n=0;n<f.getModuleCount();n+=1){e+=\"<tr>\";for(var o=0;o<f.getModuleCount();o+=1)e+='<td style=\"',e+=\" border-width: 0px; border-style: none;\",e+=\" border-collapse: collapse;\",e+=\" padding: 0px; margin: 0px;\",e+=\" width: \"+t+\"px;\",e+=\" height: \"+t+\"px;\",e+=\" background-color: \",e+=f.isDark(n,o)?\"#000000\":\"#ffffff\",e+=\";\",e+='\"/>';e+=\"</tr>\"}return e+=\"</tbody>\",e+=\"</table>\"},f.createSvgTag=function(t,r,e,n){var o={};\"object\"==typeof arguments[0]&&(t=(o=arguments[0]).cellSize,r=o.margin,e=o.alt,n=o.title),t=t||2,r=void 0===r?4*t:r,(e=\"string\"==typeof e?{text:e}:e||{}).text=e.text||null,e.id=e.text?e.id||\"qrcode-description\":null,(n=\"string\"==typeof n?{text:n}:n||{}).text=n.text||null,n.id=n.text?n.id||\"qrcode-title\":null;var i,a,u,c,g=f.getModuleCount()*t+2*r,l=\"\";for(c=\"l\"+t+\",0 0,\"+t+\" -\"+t+\",0 0,-\"+t+\"z \",l+='<svg version=\"1.1\" xmlns=\"http://www.w3.org/2000/svg\"',l+=o.scalable?\"\":' width=\"'+g+'px\" height=\"'+g+'px\"',l+=' viewBox=\"0 0 '+g+\" \"+g+'\" ',l+=' preserveAspectRatio=\"xMinYMin meet\"',l+=n.text||e.text?' role=\"img\" aria-labelledby=\"'+y([n.id,e.id].join(\" \").trim())+'\"':\"\",l+=\">\",l+=n.text?'<title id=\"'+y(n.id)+'\">'+y(n.text)+\"</title>\":\"\",l+=e.text?'<description id=\"'+y(e.id)+'\">'+y(e.text)+\"</description>\":\"\",l+='<rect width=\"100%\" height=\"100%\" fill=\"white\" cx=\"0\" cy=\"0\"/>',l+='<path d=\"',a=0;a<f.getModuleCount();a+=1)for(u=a*t+r,i=0;i<f.getModuleCount();i+=1)f.isDark(a,i)&&(l+=\"M\"+(i*t+r)+\",\"+u+c);return l+='\" stroke=\"transparent\" fill=\"black\"/>',l+=\"</svg>\"},f.createDataURL=function(t,r){t=t||2,r=void 0===r?4*t:r;var e=f.getModuleCount()*t+2*r,n=r,o=e-r;return I(e,e,function(r,e){if(n<=r&&r<o&&n<=e&&e<o){var i=Math.floor((r-n)/t),a=Math.floor((e-n)/t);return f.isDark(a,i)?0:1}return 1})},f.createImgTag=function(t,r,e){t=t||2,r=void 0===r?4*t:r;var n=f.getModuleCount()*t+2*r,o=\"\";return o+=\"<img\",o+=' src=\"',o+=f.createDataURL(t,r),o+='\"',o+=' width=\"',o+=n,o+='\"',o+=' height=\"',o+=n,o+='\"',e&&(o+=' alt=\"',o+=y(e),o+='\"'),o+=\"/>\"};var y=function(t){for(var r=\"\",e=0;e<t.length;e+=1){var n=t.charAt(e);switch(n){case\"<\":r+=\"&lt;\";break;case\">\":r+=\"&gt;\";break;case\"&\":r+=\"&amp;\";break;case'\"':r+=\"&quot;\";break;default:r+=n}}return r};return f.createASCII=function(t,r){if((t=t||1)<2)return function(t){t=void 0===t?2:t;var r,e,n,o,i,a=1*f.getModuleCount()+2*t,u=t,c=a-t,g={\"\u2588\u2588\":\"\u2588\",\"\u2588 \":\"\u2580\",\" \u2588\":\"\u2584\",\"  \":\" \"},l={\"\u2588\u2588\":\"\u2580\",\"\u2588 \":\"\u2580\",\" \u2588\":\" \",\"  \":\" \"},h=\"\";for(r=0;r<a;r+=2){for(n=Math.floor((r-u)/1),o=Math.floor((r+1-u)/1),e=0;e<a;e+=1)i=\"\u2588\",u<=e&&e<c&&u<=r&&r<c&&f.isDark(n,Math.floor((e-u)/1))&&(i=\" \"),u<=e&&e<c&&u<=r+1&&r+1<c&&f.isDark(o,Math.floor((e-u)/1))?i+=\" \":i+=\"\u2588\",h+=t<1&&r+1>=c?l[i]:g[i];h+=\"\\n\"}return a%2&&t>0?h.substring(0,h.length-a-1)+Array(a+1).join(\"\u2580\"):h.substring(0,h.length-1)}(r);t-=1,r=void 0===r?2*t:r;var e,n,o,i,a=f.getModuleCount()*t+2*r,u=r,c=a-r,g=Array(t+1).join(\"\u2588\u2588\"),l=Array(t+1).join(\"  \"),h=\"\",s=\"\";for(e=0;e<a;e+=1){for(o=Math.floor((e-u)/t),s=\"\",n=0;n<a;n+=1)i=1,u<=n&&n<c&&u<=e&&e<c&&f.isDark(o,Math.floor((n-u)/t))&&(i=0),s+=i?g:l;for(o=0;o<t;o+=1)h+=s+\"\\n\"}return h.substring(0,h.length-1)},f.renderTo2dContext=function(t,r){r=r||2;for(var e=f.getModuleCount(),n=0;n<e;n++)for(var o=0;o<e;o++)t.fillStyle=f.isDark(n,o)?\"black\":\"white\",t.fillRect(o*r,n*r,r,r)},f};t.stringToBytes=(t.stringToBytesFuncs={default:function(t){for(var r=[],e=0;e<t.length;e+=1){var n=t.charCodeAt(e);r.push(255&n)}return r}}).default,t.createStringToBytes=function(t,r){var e=function(){for(var e=S(t),n=function(){var t=e.read();if(-1==t)throw\"eof\";return t},o=0,i={};;){var a=e.read();if(-1==a)break;var u=n(),f=n()<<8|n();i[String.fromCharCode(a<<8|u)]=f,o+=1}if(o!=r)throw o+\" != \"+r;return i}(),n=\"?\".charCodeAt(0);return function(t){for(var r=[],o=0;o<t.length;o+=1){var i=t.charCodeAt(o);if(i<128)r.push(i);else{var a=e[t.charAt(o)];\"number\"==typeof a?(255&a)==a?r.push(a):(r.push(a>>>8),r.push(255&a)):r.push(n)}}return r}};var r,e,n,o,i,a=1,u=2,f=4,c=8,g={L:1,M:0,Q:3,H:2},l=0,h=1,s=2,v=3,d=4,w=5,p=6,y=7,B=(r=[[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]],e=1335,n=7973,i=function(t){for(var r=0;0!=t;)r+=1,t>>>=1;return r},(o={}).getBCHTypeInfo=function(t){for(var r=t<<10;i(r)-i(e)>=0;)r^=e<<i(r)-i(e);return 21522^(t<<10|r)},o.getBCHTypeNumber=function(t){for(var r=t<<12;i(r)-i(n)>=0;)r^=n<<i(r)-i(n);return t<<12|r},o.getPatternPosition=function(t){return r[t-1]},o.getMaskFunction=function(t){switch(t){case l:return function(t,r){return(t+r)%2==0};case h:return function(t,r){return t%2==0};case s:return function(t,r){return r%3==0};case v:return function(t,r){return(t+r)%3==0};case d:return function(t,r){return(Math.floor(t/2)+Math.floor(r/3))%2==0};case w:return function(t,r){return t*r%2+t*r%3==0};case p:return function(t,r){return(t*r%2+t*r%3)%2==0};case y:return function(t,r){return(t*r%3+(t+r)%2)%2==0};default:throw\"bad maskPattern:\"+t}},o.getErrorCorrectPolynomial=function(t){for(var r=k([1],0),e=0;e<t;e+=1)r=r.multiply(k([1,C.gexp(e)],0));return r},o.getLengthInBits=function(t,r){if(1<=r&&r<10)switch(t){case a:return 10;case u:return 9;case f:case c:return 8;default:throw\"mode:\"+t}else if(r<27)switch(t){case a:return 12;case u:return 11;case f:return 16;case c:return 10;default:throw\"mode:\"+t}else{if(!(r<41))throw\"type:\"+r;switch(t){case a:return 14;case u:return 13;case f:return 16;case c:return 12;default:throw\"mode:\"+t}}},o.getLostPoint=function(t){for(var r=t.getModuleCount(),e=0,n=0;n<r;n+=1)for(var o=0;o<r;o+=1){for(var i=0,a=t.isDark(n,o),u=-1;u<=1;u+=1)if(!(n+u<0||r<=n+u))for(var f=-1;f<=1;f+=1)o+f<0||r<=o+f||0==u&&0==f||a==t.isDark(n+u,o+f)&&(i+=1);i>5&&(e+=3+i-5)}for(n=0;n<r-1;n+=1)for(o=0;o<r-1;o+=1){var c=0;t.isDark(n,o)&&(c+=1),t.isDark(n+1,o)&&(c+=1),t.isDark(n,o+1)&&(c+=1),t.isDark(n+1,o+1)&&(c+=1),0!=c&&4!=c||(e+=3)}for(n=0;n<r;n+=1)for(o=0;o<r-6;o+=1)t.isDark(n,o)&&!t.isDark(n,o+1)&&t.isDark(n,o+2)&&t.isDark(n,o+3)&&t.isDark(n,o+4)&&!t.isDark(n,o+5)&&t.isDark(n,o+6)&&(e+=40);for(o=0;o<r;o+=1)for(n=0;n<r-6;n+=1)t.isDark(n,o)&&!t.isDark(n+1,o)&&t.isDark(n+2,o)&&t.isDark(n+3,o)&&t.isDark(n+4,o)&&!t.isDark(n+5,o)&&t.isDark(n+6,o)&&(e+=40);var g=0;for(o=0;o<r;o+=1)for(n=0;n<r;n+=1)t.isDark(n,o)&&(g+=1);return e+=Math.abs(100*g/r/r-50)/5*10},o),C=function(){for(var t=new Array(256),r=new Array(256),e=0;e<8;e+=1)t[e]=1<<e;for(e=8;e<256;e+=1)t[e]=t[e-4]^t[e-5]^t[e-6]^t[e-8];for(e=0;e<255;e+=1)r[t[e]]=e;var n={glog:function(t){if(t<1)throw\"glog(\"+t+\")\";return r[t]},gexp:function(r){for(;r<0;)r+=255;for(;r>=256;)r-=255;return t[r]}};return n}();function k(t,r){if(void 0===t.length)throw t.length+\"/\"+r;var e=function(){for(var e=0;e<t.length&&0==t[e];)e+=1;for(var n=new Array(t.length-e+r),o=0;o<t.length-e;o+=1)n[o]=t[o+e];return n}(),n={getAt:function(t){return e[t]},getLength:function(){return e.length},multiply:function(t){for(var r=new Array(n.getLength()+t.getLength()-1),e=0;e<n.getLength();e+=1)for(var o=0;o<t.getLength();o+=1)r[e+o]^=C.gexp(C.glog(n.getAt(e))+C.glog(t.getAt(o)));return k(r,0)},mod:function(t){if(n.getLength()-t.getLength()<0)return n;for(var r=C.glog(n.getAt(0))-C.glog(t.getAt(0)),e=new Array(n.getLength()),o=0;o<n.getLength();o+=1)e[o]=n.getAt(o);for(o=0;o<t.getLength();o+=1)e[o]^=C.gexp(C.glog(t.getAt(o))+r);return k(e,0).mod(t)}};return n}var A=function(){var t=[[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12,7,37,13],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]],r=function(t,r){var e={};return e.totalCount=t,e.dataCount=r,e},e={};return e.getRSBlocks=function(e,n){var o=function(r,e){switch(e){case g.L:return t[4*(r-1)+0];case g.M:return t[4*(r-1)+1];case g.Q:return t[4*(r-1)+2];case g.H:return t[4*(r-1)+3];default:return}}(e,n);if(void 0===o)throw\"bad rs block @ typeNumber:\"+e+\"/errorCorrectionLevel:\"+n;for(var i=o.length/3,a=[],u=0;u<i;u+=1)for(var f=o[3*u+0],c=o[3*u+1],l=o[3*u+2],h=0;h<f;h+=1)a.push(r(c,l));return a},e}(),b=function(){var t=[],r=0,e={getBuffer:function(){return t},getAt:function(r){var e=Math.floor(r/8);return 1==(t[e]>>>7-r%8&1)},put:function(t,r){for(var n=0;n<r;n+=1)e.putBit(1==(t>>>r-n-1&1))},getLengthInBits:function(){return r},putBit:function(e){var n=Math.floor(r/8);t.length<=n&&t.push(0),e&&(t[n]|=128>>>r%8),r+=1}};return e},M=function(t){var r=a,e=t,n={getMode:function(){return r},getLength:function(t){return e.length},write:function(t){for(var r=e,n=0;n+2<r.length;)t.put(o(r.substring(n,n+3)),10),n+=3;n<r.length&&(r.length-n==1?t.put(o(r.substring(n,n+1)),4):r.length-n==2&&t.put(o(r.substring(n,n+2)),7))}},o=function(t){for(var r=0,e=0;e<t.length;e+=1)r=10*r+i(t.charAt(e));return r},i=function(t){if(\"0\"<=t&&t<=\"9\")return t.charCodeAt(0)-\"0\".charCodeAt(0);throw\"illegal char :\"+t};return n},x=function(t){var r=u,e=t,n={getMode:function(){return r},getLength:function(t){return e.length},write:function(t){for(var r=e,n=0;n+1<r.length;)t.put(45*o(r.charAt(n))+o(r.charAt(n+1)),11),n+=2;n<r.length&&t.put(o(r.charAt(n)),6)}},o=function(t){if(\"0\"<=t&&t<=\"9\")return t.charCodeAt(0)-\"0\".charCodeAt(0);if(\"A\"<=t&&t<=\"Z\")return t.charCodeAt(0)-\"A\".charCodeAt(0)+10;switch(t){case\" \":return 36;case\"$\":return 37;case\"%\":return 38;case\"*\":return 39;case\"+\":return 40;case\"-\":return 41;case\".\":return 42;case\"/\":return 43;case\":\":return 44;default:throw\"illegal char :\"+t}};return n},m=function(r){var e=f,n=t.stringToBytes(r),o={getMode:function(){return e},getLength:function(t){return n.length},write:function(t){for(var r=0;r<n.length;r+=1)t.put(n[r],8)}};return o},L=function(r){var e=c,n=t.stringToBytesFuncs.SJIS;if(!n)throw\"sjis not supported.\";!function(){var t=n(\"\u53cb\");if(2!=t.length||38726!=(t[0]<<8|t[1]))throw\"sjis not supported.\"}();var o=n(r),i={getMode:function(){return e},getLength:function(t){return~~(o.length/2)},write:function(t){for(var r=o,e=0;e+1<r.length;){var n=(255&r[e])<<8|255&r[e+1];if(33088<=n&&n<=40956)n-=33088;else{if(!(57408<=n&&n<=60351))throw\"illegal char at \"+(e+1)+\"/\"+n;n-=49472}n=192*(n>>>8&255)+(255&n),t.put(n,13),e+=2}if(e<r.length)throw\"illegal char at \"+(e+1)}};return i},D=function(){var t=[],r={writeByte:function(r){t.push(255&r)},writeShort:function(t){r.writeByte(t),r.writeByte(t>>>8)},writeBytes:function(t,e,n){e=e||0,n=n||t.length;for(var o=0;o<n;o+=1)r.writeByte(t[o+e])},writeString:function(t){for(var e=0;e<t.length;e+=1)r.writeByte(t.charCodeAt(e))},toByteArray:function(){return t},toString:function(){var r=\"\";r+=\"[\";for(var e=0;e<t.length;e+=1)e>0&&(r+=\",\"),r+=t[e];return r+=\"]\"}};return r},S=function(t){var r=t,e=0,n=0,o=0,i={read:function(){for(;o<8;){if(e>=r.length){if(0==o)return-1;throw\"unexpected end of file./\"+o}var t=r.charAt(e);if(e+=1,\"=\"==t)return o=0,-1;t.match(/^\\s$/)||(n=n<<6|a(t.charCodeAt(0)),o+=6)}var i=n>>>o-8&255;return o-=8,i}},a=function(t){if(65<=t&&t<=90)return t-65;if(97<=t&&t<=122)return t-97+26;if(48<=t&&t<=57)return t-48+52;if(43==t)return 62;if(47==t)return 63;throw\"c:\"+t};return i},I=function(t,r,e){for(var n=function(t,r){var e=t,n=r,o=new Array(t*r),i={setPixel:function(t,r,n){o[r*e+t]=n},write:function(t){t.writeString(\"GIF87a\"),t.writeShort(e),t.writeShort(n),t.writeByte(128),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(0),t.writeByte(255),t.writeByte(255),t.writeByte(255),t.writeString(\",\"),t.writeShort(0),t.writeShort(0),t.writeShort(e),t.writeShort(n),t.writeByte(0);var r=a(2);t.writeByte(2);for(var o=0;r.length-o>255;)t.writeByte(255),t.writeBytes(r,o,255),o+=255;t.writeByte(r.length-o),t.writeBytes(r,o,r.length-o),t.writeByte(0),t.writeString(\";\")}},a=function(t){for(var r=1<<t,e=1+(1<<t),n=t+1,i=u(),a=0;a<r;a+=1)i.add(String.fromCharCode(a));i.add(String.fromCharCode(r)),i.add(String.fromCharCode(e));var f,c,g,l=D(),h=(f=l,c=0,g=0,{write:function(t,r){if(t>>>r!=0)throw\"length over\";for(;c+r>=8;)f.writeByte(255&(t<<c|g)),r-=8-c,t>>>=8-c,g=0,c=0;g|=t<<c,c+=r},flush:function(){c>0&&f.writeByte(g)}});h.write(r,n);var s=0,v=String.fromCharCode(o[s]);for(s+=1;s<o.length;){var d=String.fromCharCode(o[s]);s+=1,i.contains(v+d)?v+=d:(h.write(i.indexOf(v),n),i.size()<4095&&(i.size()==1<<n&&(n+=1),i.add(v+d)),v=d)}return h.write(i.indexOf(v),n),h.write(e,n),h.flush(),l.toByteArray()},u=function(){var t={},r=0,e={add:function(n){if(e.contains(n))throw\"dup key:\"+n;t[n]=r,r+=1},size:function(){return r},indexOf:function(r){return t[r]},contains:function(r){return void 0!==t[r]}};return e};return i}(t,r),o=0;o<r;o+=1)for(var i=0;i<t;i+=1)n.setPixel(i,o,e(i,o));var a=D();n.write(a);for(var u=function(){var t=0,r=0,e=0,n=\"\",o={},i=function(t){n+=String.fromCharCode(a(63&t))},a=function(t){if(t<0);else{if(t<26)return 65+t;if(t<52)return t-26+97;if(t<62)return t-52+48;if(62==t)return 43;if(63==t)return 47}throw\"n:\"+t};return o.writeByte=function(n){for(t=t<<8|255&n,r+=8,e+=1;r>=6;)i(t>>>r-6),r-=6},o.flush=function(){if(r>0&&(i(t<<6-r),t=0,r=0),e%3!=0)for(var o=3-e%3,a=0;a<o;a+=1)n+=\"=\"},o.toString=function(){return n},o}(),f=a.toByteArray(),c=0;c<f.length;c+=1)u.writeByte(f[c]);return u.flush(),\"data:image/gif;base64,\"+u};return t}();qrcode.stringToBytesFuncs[\"UTF-8\"]=function(t){return function(t){for(var r=[],e=0;e<t.length;e++){var n=t.charCodeAt(e);n<128?r.push(n):n<2048?r.push(192|n>>6,128|63&n):n<55296||n>=57344?r.push(224|n>>12,128|n>>6&63,128|63&n):(e++,n=65536+((1023&n)<<10|1023&t.charCodeAt(e)),r.push(240|n>>18,128|n>>12&63,128|n>>6&63,128|63&n))}return r}(t)},function(t){\"function\"==typeof define&&define.amd?define([],t):\"object\"==typeof exports&&(module.exports=t())}(function(){return qrcode});";
