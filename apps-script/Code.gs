/**
 * Private Google Apps Script backend for Daily Intake Ledger.
 *
 * Setup:
 * 1. Open your PRIVATE Google Sheet (do NOT publish it to the web or share it).
 * 2. Go to Extensions -> Apps Script.
 * 3. Paste this code into Code.gs and save.
 * 4. Go to Project Settings (gear icon) -> Script Properties -> Add script property:
 *      Property: LEDGER_PASSWORD
 *      Value:    <your strong password>
 * 5. Click Deploy -> New deployment -> Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone (requests are still rejected without LEDGER_PASSWORD)
 * 6. Copy the Web App URL and use it inside the locked site's setup.
 */

function doPost(e) {
  try {
    var payload = {};
    if (e && e.postData && e.postData.contents) {
      payload = JSON.parse(e.postData.contents);
    }

    var expected = PropertiesService.getScriptProperties().getProperty("LEDGER_PASSWORD");
    if (!expected) {
      return jsonOut({ ok: false, error: "Server password is not configured in Script Properties." });
    }

    var provided = typeof payload.password === "string" ? payload.password : "";
    if (!timingSafeEqual(provided, expected)) {
      return jsonOut({ ok: false, error: "Invalid password." });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheetName = PropertiesService.getScriptProperties().getProperty("LEDGER_SHEET_NAME");
    var sheet = sheetName ? ss.getSheetByName(sheetName) : ss.getSheets()[0];
    if (!sheet) {
      return jsonOut({ ok: false, error: "Target sheet not found." });
    }

    var values = sheet.getDataRange().getValues();
    if (values.length < 2) {
      return jsonOut({ ok: true, rows: [] });
    }

    var tz = ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone();
    var headers = values[0].map(function (h) {
      return String(h || "").trim().toLowerCase();
    });

    var idx = {
      date: findCol(headers, ["date"]),
      meal: findCol(headers, ["meal", "food", "item"]),
      portion: findCol(headers, ["portion", "serving", "amount"]),
      calories: findCol(headers, ["calories", "kcal", "cal"]),
      protein: findCol(headers, ["protein", "protein_g", "protein (g)", "p"]),
      carbs: findCol(headers, ["carbs", "carbs_g", "carbohydrates", "carbs (g)", "c"]),
      fat: findCol(headers, ["fat", "fat_g", "fats", "fat (g)", "f"]),
      notes: findCol(headers, ["notes", "note"])
    };

    if (idx.date < 0 || idx.meal < 0 || idx.calories < 0) {
      return jsonOut({ ok: false, error: "Missing required columns: Date, Meal, Calories." });
    }

    var rows = [];
    for (var i = 1; i < values.length; i++) {
      var r = values[i];
      var rawDate = r[idx.date];
      var dateStr = rawDate instanceof Date
        ? Utilities.formatDate(rawDate, tz, "yyyy-MM-dd")
        : String(rawDate || "").trim();
      var mealStr = String(r[idx.meal] || "").trim();

      if (!dateStr || !mealStr) continue;

      rows.push({
        date: dateStr,
        meal: mealStr,
        portion: idx.portion < 0 ? "" : String(r[idx.portion] || "").trim(),
        calories: toNumber(r[idx.calories]),
        protein: idx.protein < 0 ? 0 : toNumber(r[idx.protein]),
        carbs: idx.carbs < 0 ? 0 : toNumber(r[idx.carbs]),
        fat: idx.fat < 0 ? 0 : toNumber(r[idx.fat]),
        notes: idx.notes < 0 ? "" : String(r[idx.notes] || "").trim()
      });
    }

    return jsonOut({ ok: true, rows: rows });
  } catch (err) {
    return jsonOut({ ok: false, error: err && err.message ? err.message : "Unexpected error." });
  }
}

function doGet() {
  return jsonOut({ ok: false, error: "Use POST with password." });
}

function findCol(headers, names) {
  for (var i = 0; i < names.length; i++) {
    var idx = headers.indexOf(names[i]);
    if (idx >= 0) return idx;
  }
  return -1;
}

function toNumber(v) {
  if (typeof v === "number") return isFinite(v) ? v : 0;
  var n = parseFloat(String(v || "").replace(/[^0-9.-]/g, ""));
  return isFinite(n) ? n : 0;
}

function timingSafeEqual(a, b) {
  var da = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(a), Utilities.Charset.UTF_8);
  var db = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(b), Utilities.Charset.UTF_8);
  if (da.length !== db.length) return false;
  var diff = 0;
  for (var i = 0; i < da.length; i++) {
    diff |= (da[i] ^ db[i]);
  }
  return diff === 0;
}

function jsonOut(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
