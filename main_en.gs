/**
 * --------------------------------------------------------------------------
 * PMax Asset Group Performance Analyzer — Google Ads Script
 * --------------------------------------------------------------------------
 * Extracts PMax asset group metrics and appends to Sheets with date column
 * for historical tracking. Email summary with top/bottom asset groups.
 *
 * Author:  Thibault Fayol — Thibault Fayol Consulting
 * Website: https://thibaultfayol.com
 * License: MIT
 * --------------------------------------------------------------------------
 */

var CONFIG = {
  TEST_MODE: true,
  SHEET_URL: "https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/edit",
  EMAIL: "you@domain.com",
  DATE_RANGE: "LAST_30_DAYS",
  TOP_N: 5
};

function main() {
  try {
    Logger.log("=== PMax Asset Group Performance Analyzer ===");
    Logger.log("Mode: " + (CONFIG.TEST_MODE ? "TEST (dry run)" : "LIVE"));

    var query =
      "SELECT asset_group.name, campaign.name, " +
      "metrics.clicks, metrics.impressions, metrics.conversions, " +
      "metrics.conversions_value, metrics.cost_micros " +
      "FROM asset_group " +
      "WHERE segments.date DURING " + CONFIG.DATE_RANGE + " " +
      "AND metrics.cost_micros > 0";

    var rows = AdsApp.search(query);
    var data = [];

    while (rows.hasNext()) {
      var row = rows.next();
      var cost = row.metrics.costMicros / 1000000;
      var impressions = row.metrics.impressions;
      var clicks = row.metrics.clicks;
      var conversions = row.metrics.conversions;
      var convValue = row.metrics.conversionsValue;

      data.push({
        campaign: row.campaign.name,
        assetGroup: row.assetGroup.name,
        impressions: impressions,
        clicks: clicks,
        ctr: impressions > 0 ? (clicks / impressions * 100) : 0,
        conversions: conversions,
        convValue: convValue,
        cost: cost,
        roas: cost > 0 ? (convValue / cost) : 0,
        cpa: conversions > 0 ? (cost / conversions) : 0
      });
    }

    Logger.log("Asset groups extracted: " + data.length);

    if (data.length === 0) {
      Logger.log("No PMax asset group data found.");
      return;
    }

    data.sort(function(a, b) { return b.cost - a.cost; });

    var logLimit = Math.min(data.length, 10);
    for (var i = 0; i < logLimit; i++) {
      var d = data[i];
      Logger.log("  " + d.campaign + " > " + d.assetGroup + " | Cost: " + d.cost.toFixed(2) +
                 " | Conv: " + d.conversions + " | ROAS: " + d.roas.toFixed(2));
    }

    if (!CONFIG.TEST_MODE) {
      appendToSheet(data);
    }

    sendSummary(data);
    Logger.log("=== Done ===");

  } catch (e) {
    Logger.log("ERROR: " + e.message);
    MailApp.sendEmail(CONFIG.EMAIL, "PMax Asset Analyzer — Script Error",
      "Error:\n\n" + e.message + "\n\nStack: " + e.stack);
  }
}

function appendToSheet(data) {
  var ss = SpreadsheetApp.openByUrl(CONFIG.SHEET_URL);
  var sheet = ss.getSheetByName("Asset Groups") || ss.insertSheet("Asset Groups");

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Date", "Campaign", "Asset Group", "Impressions", "Clicks", "CTR %",
                     "Conversions", "Conv Value", "Cost", "ROAS", "CPA"]);
  }

  var today = Utilities.formatDate(new Date(), AdsApp.currentAccount().getTimeZone(), "yyyy-MM-dd");
  var rows = [];
  for (var i = 0; i < data.length; i++) {
    var d = data[i];
    rows.push([today, d.campaign, d.assetGroup, d.impressions, d.clicks, d.ctr.toFixed(2),
               d.conversions, d.convValue.toFixed(2), d.cost.toFixed(2), d.roas.toFixed(2), d.cpa.toFixed(2)]);
  }

  var startRow = sheet.getLastRow() + 1;
  sheet.getRange(startRow, 1, rows.length, rows[0].length).setValues(rows);
  Logger.log("Appended " + rows.length + " rows (date: " + today + ").");
}

function sendSummary(data) {
  var account = AdsApp.currentAccount().getName();
  var byRoas = data.slice().sort(function(a, b) { return b.roas - a.roas; });
  var byRoasAsc = data.slice().sort(function(a, b) { return a.roas - b.roas; });

  var subject = "PMax Asset Groups: " + data.length + " analyzed — " + account;

  var body = "PMax Asset Group Performance Analyzer\n";
  body += "Account: " + account + "\n";
  body += "Date range: " + CONFIG.DATE_RANGE + "\n";
  body += "Total asset groups: " + data.length + "\n\n";

  body += "TOP " + CONFIG.TOP_N + " (by ROAS):\n";
  body += "-------------------------------------------\n";
  var topLimit = Math.min(byRoas.length, CONFIG.TOP_N);
  for (var i = 0; i < topLimit; i++) {
    var t = byRoas[i];
    body += (i + 1) + ". " + t.assetGroup + " (" + t.campaign + ")\n";
    body += "   ROAS: " + t.roas.toFixed(2) + "x | Conv: " + t.conversions +
            " | Cost: " + t.cost.toFixed(2) + "\n";
  }

  body += "\nBOTTOM " + CONFIG.TOP_N + " (lowest ROAS):\n";
  body += "-------------------------------------------\n";
  var bottomLimit = Math.min(byRoasAsc.length, CONFIG.TOP_N);
  for (var j = 0; j < bottomLimit; j++) {
    var b = byRoasAsc[j];
    body += (j + 1) + ". " + b.assetGroup + " (" + b.campaign + ")\n";
    body += "   ROAS: " + b.roas.toFixed(2) + "x | Conv: " + b.conversions +
            " | Cost: " + b.cost.toFixed(2) + "\n";
  }

  MailApp.sendEmail(CONFIG.EMAIL, subject, body);
  Logger.log("Summary sent to " + CONFIG.EMAIL);
}
