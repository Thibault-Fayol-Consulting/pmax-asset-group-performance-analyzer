# PMax Asset Group Performance Analyzer

A Google Ads Script that extracts Performance Max asset group metrics and exports them to Google Sheets with historical date tracking.

## What It Does

- Queries all PMax asset groups with spend via GAQL
- Calculates CTR, ROAS, and CPA for each asset group
- Appends data to Google Sheets with a date column (preserves history)
- Sends an email summary with top and bottom asset groups by ROAS

## Setup

1. In Google Ads, go to Tools > Bulk Actions > Scripts
2. Click + to create a new script
3. Paste the contents of main_en.gs (or main_fr.gs for French)
4. Update the CONFIG block with your settings
5. Authorize the script when prompted
6. Create a Google Sheet and paste its URL into CONFIG.SHEET_URL
7. Set TEST_MODE to false when ready to write data
8. Schedule to run weekly for consistent historical tracking

## CONFIG Reference

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| TEST_MODE | boolean | true | When true, logs only. When false, writes to Sheet and sends email. |
| SHEET_URL | string | - | URL of the Google Sheet for data export. |
| EMAIL | string | - | Email address for summary notifications. |
| DATE_RANGE | string | LAST_30_DAYS | GAQL date range for analysis. |
| TOP_N | number | 5 | Number of top/bottom asset groups to highlight in the email. |

## How It Works

1. Runs a GAQL query against asset_group filtered by date range and minimum spend
2. Calculates derived metrics (CTR, ROAS, CPA) for each asset group
3. Appends all data with today's date (does not clear previous data)
4. Creates sheet tab and header automatically on first run
5. Sends an email with top N (by ROAS) and bottom N asset groups

## Historical Tracking

This analyzer appends new rows with a date column, enabling trend charts, week-over-week comparison, and identification of declining or improving asset groups.

## Requirements

- Google Ads account with active Performance Max campaigns
- Google Sheets (for data export)
- Script authorization for Sheets and email

## Languages

- main_en.gs - English
- main_fr.gs - French

## License

MIT - Thibault Fayol Consulting
