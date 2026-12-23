/**
 * PMS — خادم Google Apps Script
 * يُربط بملف جوجل شيت فيه ورقتان:
 *   Staff        : name | email | title | department | manager_email
 *   Submissions  : (يُنشأ تلقائياً) at | email | name | total | band | json
 *
 * يتحقق من حساب جوجل للمستخدم على الخادم، ويعيد لكل مستخدم ما تسمح به صلاحيته فقط.
 * انشر هذا الملف كتطبيق ويب (Deploy ▸ New deployment ▸ Web app)،
 * Execute as: Me — Who has access: Anyone.
 */

// ===== الإعدادات =====
var CLIENT_ID   = 'ضع_هنا_GOOGLE_CLIENT_ID.apps.googleusercontent.com';
var SUPER_ADMINS = ['waleed.hassan@rpi.edu.sa'];     // يرى كل شيء ويحرّر
var ALL_ACCESS   = ['ceo@example.com', 'hr@example.com']; // يرى جميع الموظفين
var STAFF_SHEET  = 'Staff';
var SUBS_SHEET   = 'Submissions';
// =====================

function doPost(e) {
  var out = { ok: false };
  try {
    var req = JSON.parse(e.postData.contents || '{}');
    var email = verify(req.token);           // التحقق من جوجل على الخادم
    if (!email) throw 'unauthenticated';
    var action = req.action;
    if (action === 'me')      out = { ok: true, email: email, role: roleOf(email) };
    else if (action === 'staff')  out = { ok: true, rows: visibleRows(email) };
    else if (action === 'submit') out = { ok: true, saved: saveSubmission(email, req.data) };
    else if (action === 'submissions') out = { ok: true, rows: submissions(email) };
    else throw 'unknown action';
  } catch (err) {
    out = { ok: false, error: String(err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out))
    .setMimeType(ContentService.MimeType.JSON);
}

// يتحقق من رمز هوية جوجل مقابل خوادم جوجل، ويعيد البريد إن صحّ
function verify(token) {
  if (!token) return null;
  try {
    var res = UrlFetchApp.fetch(
      'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token),
      { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return null;
    var p = JSON.parse(res.getContentText());
    if (p.aud !== CLIENT_ID) return null;                 // الرمز لتطبيقنا؟
    if (p.email_verified === 'false' || p.email_verified === false) return null;
    if (Number(p.exp) * 1000 < Date.now()) return null;   // غير منتهٍ؟
    return String(p.email || '').toLowerCase();
  } catch (e) { return null; }
}

function staff() {
  var sh = SpreadsheetApp.getActive().getSheetByName(STAFF_SHEET);
  if (!sh) return [];
  var v = sh.getDataRange().getValues();
  var out = [];
  for (var i = 1; i < v.length; i++) {               // تجاوز صف العناوين
    var email = String(v[i][1] || '').trim().toLowerCase();
    if (!/@/.test(email)) continue;
    out.push({ name: String(v[i][0] || '').trim(), email: email,
               title: String(v[i][2] || '').trim(), dept: String(v[i][3] || '').trim(),
               mgr: String(v[i][4] || '').trim().toLowerCase() });
  }
  return out;
}

function roleOf(email) {
  email = String(email).toLowerCase();
  if (SUPER_ADMINS.map(low).indexOf(email) >= 0) return 'super';
  if (ALL_ACCESS.map(low).indexOf(email) >= 0)   return 'all';
  var s = staff();
  if (s.some(function (r) { return r.mgr === email; })) return 'manager';
  if (s.some(function (r) { return r.email === email; })) return 'employee';
  return 'unknown';
}

function team(email, s) {                   // التابعون المباشرون وغير المباشرين
  email = low(email);
  var out = [], seen = {}; seen[email] = 1; var q = [email];
  while (q.length) {
    var n = [];
    s.forEach(function (r) {
      if (q.indexOf(r.mgr) >= 0 && !seen[r.email]) { seen[r.email] = 1; out.push(r); n.push(r.email); }
    });
    q = n;
  }
  return out;
}

function visibleRows(email) {               // الحارس الفعلي: التصفية على الخادم
  var r = roleOf(email), s = staff();
  if (r === 'super' || r === 'all') return s;
  if (r === 'manager') return team(email, s);
  if (r === 'employee') return s.filter(function (x) { return x.email === low(email); });
  return [];
}

function saveSubmission(email, data) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(SUBS_SHEET);
  if (!sh) { sh = ss.insertSheet(SUBS_SHEET);
    sh.appendRow(['at', 'email', 'name', 'total', 'band', 'json']); }
  data = data || {};
  sh.appendRow([new Date(), email, String(data.name || ''),
                Number(data.total || 0), String(data.band || ''),
                JSON.stringify(data).slice(0, 48000)]);
  return true;
}

function submissions(email) {               // للمشرف والموارد البشرية فقط
  var r = roleOf(email);
  if (r !== 'super' && r !== 'all') return [];
  var sh = SpreadsheetApp.getActive().getSheetByName(SUBS_SHEET);
  if (!sh) return [];
  var v = sh.getDataRange().getValues(), out = [];
  for (var i = 1; i < v.length; i++)
    out.push({ at: v[i][0], email: v[i][1], name: v[i][2], total: v[i][3], band: v[i][4] });
  return out.reverse();
}

function low(x) { return String(x || '').toLowerCase(); }
