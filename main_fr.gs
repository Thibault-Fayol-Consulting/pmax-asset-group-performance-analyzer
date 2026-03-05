/**
 * pmax-asset-group-performance-analyzer - Script Google Ads for SMBs
 * Author: Thibault Fayol
 */
var CONFIG = { TEST_MODE: true };
function main(){
  var query = "SELECT asset_group.name, metrics.clicks FROM asset_group WHERE metrics.clicks > 0";
  var report = AdsApp.search(query);
  while(report.hasNext()){
    var row = report.next();
    Logger.log(row.assetGroup.name + " clicks: " + row.metrics.clicks);
  }
}