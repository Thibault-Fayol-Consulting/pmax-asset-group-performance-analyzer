/**
 * --------------------------------------------------------------------------
 * PMax Asset Group Performance Analyzer — Script Google Ads
 * --------------------------------------------------------------------------
 * Extrait les metriques des groupes de ressources PMax et les ajoute dans
 * Sheets avec colonne date pour suivi historique.
 *
 * Auteur:  Thibault Fayol — Thibault Fayol Consulting
 * Site:    https://thibaultfayol.com
 * Licence: MIT
 * --------------------------------------------------------------------------
 */

var CONFIG = {
  TEST_MODE: true,
  SHEET_URL: "https://docs.google.com/spreadsheets/d/VOTRE_SHEET_ID/edit",
  EMAIL: "vous@domaine.com",
  DATE_RANGE: "LAST_30_DAYS",
  TOP_N: 5
};

function main() {
  try {
    Logger.log("=== Analyseur Groupes Ressources PMax ===");
    Logger.log("Mode : " + (CONFIG.TEST_MODE ? "TEST (simulation)" : "PRODUCTION"));

    var query =
      "SELECT asset_group.name, campaign.name, " +
      "metrics.clicks, metrics.impressions, metrics.conversions, " +
      "metrics.conversions_value, metrics.cost_micros " +
      "FROM asset_group " +
      "WHERE segments.date DURING " + CONFIG.DATE_RANGE + " " +
      "AND metrics.cost_micros > 0";

    var rows = AdsApp.search(query);
    var donnees = [];

    while (rows.hasNext()) {
      var row = rows.next();
      var cout = row.metrics.costMicros / 1000000;
      var impressions = row.metrics.impressions;
      var clicks = row.metrics.clicks;
      var conversions = row.metrics.conversions;
      var valeurConv = row.metrics.conversionsValue;

      donnees.push({
        campagne: row.campaign.name,
        groupeRessources: row.assetGroup.name,
        impressions: impressions,
        clicks: clicks,
        ctr: impressions > 0 ? (clicks / impressions * 100) : 0,
        conversions: conversions,
        valeurConv: valeurConv,
        cout: cout,
        roas: cout > 0 ? (valeurConv / cout) : 0,
        cpa: conversions > 0 ? (cout / conversions) : 0
      });
    }

    Logger.log("Groupes extraits : " + donnees.length);

    if (donnees.length === 0) {
      Logger.log("Aucune donnee PMax trouvee.");
      return;
    }

    donnees.sort(function(a, b) { return b.cout - a.cout; });

    var logLimit = Math.min(donnees.length, 10);
    for (var i = 0; i < logLimit; i++) {
      var d = donnees[i];
      Logger.log("  " + d.campagne + " > " + d.groupeRessources + " | Cout: " + d.cout.toFixed(2) +
                 " | Conv: " + d.conversions + " | ROAS: " + d.roas.toFixed(2));
    }

    if (!CONFIG.TEST_MODE) {
      ajouterDansSheet(donnees);
    }

    envoyerResume(donnees);
    Logger.log("=== Termine ===");

  } catch (e) {
    Logger.log("ERREUR : " + e.message);
    MailApp.sendEmail(CONFIG.EMAIL, "Analyseur PMax — Erreur Script",
      "Erreur :\n\n" + e.message + "\n\nStack : " + e.stack);
  }
}

function ajouterDansSheet(donnees) {
  var ss = SpreadsheetApp.openByUrl(CONFIG.SHEET_URL);
  var sheet = ss.getSheetByName("Groupes Ressources") || ss.insertSheet("Groupes Ressources");

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Date", "Campagne", "Groupe Ressources", "Impressions", "Clics", "CTR %",
                     "Conversions", "Valeur Conv", "Cout", "ROAS", "CPA"]);
  }

  var aujourdHui = Utilities.formatDate(new Date(), AdsApp.currentAccount().getTimeZone(), "yyyy-MM-dd");
  var lignes = [];
  for (var i = 0; i < donnees.length; i++) {
    var d = donnees[i];
    lignes.push([aujourdHui, d.campagne, d.groupeRessources, d.impressions, d.clicks, d.ctr.toFixed(2),
                 d.conversions, d.valeurConv.toFixed(2), d.cout.toFixed(2), d.roas.toFixed(2), d.cpa.toFixed(2)]);
  }

  var startRow = sheet.getLastRow() + 1;
  sheet.getRange(startRow, 1, lignes.length, lignes[0].length).setValues(lignes);
  Logger.log("Ajoute " + lignes.length + " lignes (date : " + aujourdHui + ").");
}

function envoyerResume(donnees) {
  var compte = AdsApp.currentAccount().getName();
  var parRoas = donnees.slice().sort(function(a, b) { return b.roas - a.roas; });
  var parRoasAsc = donnees.slice().sort(function(a, b) { return a.roas - b.roas; });

  var sujet = "Groupes PMax : " + donnees.length + " analyses — " + compte;

  var corps = "Analyseur Groupes Ressources PMax\n";
  corps += "Compte : " + compte + "\n";
  corps += "Periode : " + CONFIG.DATE_RANGE + "\n";
  corps += "Total groupes : " + donnees.length + "\n\n";

  corps += "TOP " + CONFIG.TOP_N + " (par ROAS) :\n";
  corps += "-------------------------------------------\n";
  var topLimit = Math.min(parRoas.length, CONFIG.TOP_N);
  for (var i = 0; i < topLimit; i++) {
    var t = parRoas[i];
    corps += (i + 1) + ". " + t.groupeRessources + " (" + t.campagne + ")\n";
    corps += "   ROAS: " + t.roas.toFixed(2) + "x | Conv: " + t.conversions +
             " | Cout: " + t.cout.toFixed(2) + "\n";
  }

  corps += "\nFLOP " + CONFIG.TOP_N + " (ROAS le plus bas) :\n";
  corps += "-------------------------------------------\n";
  var bottomLimit = Math.min(parRoasAsc.length, CONFIG.TOP_N);
  for (var j = 0; j < bottomLimit; j++) {
    var b = parRoasAsc[j];
    corps += (j + 1) + ". " + b.groupeRessources + " (" + b.campagne + ")\n";
    corps += "   ROAS: " + b.roas.toFixed(2) + "x | Conv: " + b.conversions +
             " | Cout: " + b.cout.toFixed(2) + "\n";
  }

  MailApp.sendEmail(CONFIG.EMAIL, sujet, corps);
  Logger.log("Resume envoye a " + CONFIG.EMAIL);
}
