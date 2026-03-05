/**
 * --------------------------------------------------------------------------
 * pmax-asset-group-performance-analyzer - Google Ads Script for SMBs
 * --------------------------------------------------------------------------
 * Author: Thibault Fayol - Consultant SEA PME
 * Website: https://thibaultfayol.com
 * License: MIT
 * --------------------------------------------------------------------------
 */
var CONFIG = { TEST_MODE: true, SHEET_URL: "https://docs.google.com/spreadsheets/..." };
function main() {
    Logger.log("Extraction des groupes de ressources PMax...");
    var query = "SELECT asset_group.name, campaign.name, metrics.clicks, metrics.conversions, metrics.cost_micros FROM asset_group WHERE metrics.cost_micros > 0";
    var report = AdsApp.search(query);
    if (!CONFIG.TEST_MODE) {
       var sheet = SpreadsheetApp.openByUrl(CONFIG.SHEET_URL).getActiveSheet();
       sheet.clearContents();
       sheet.appendRow(["Campaign", "Asset Group", "Clicks", "Conversions", "Cost"]);
    }
    while(report.hasNext()){
        var row = report.next();
        var cost = row.metrics.costMicros / 1000000;
        Logger.log(row.campaign.name + " > " + row.assetGroup.name + " | Coût: " + cost.toFixed(2));
        if (!CONFIG.TEST_MODE) {
            sheet.appendRow([row.campaign.name, row.assetGroup.name, row.metrics.clicks, row.metrics.conversions, cost]);
        }
    }
}
