/**
 * ============================================================
 * QM-Guru · Zeitauswertung · Backend
 * Kunde: Liebig GmbH - ISO 9001 Aufbau 2026
 * ============================================================
 *
 * Bereitstellung:
 *   1. script.google.com → Neues Projekt → diesen Code einfügen
 *   2. Bereitstellen → Neue Bereitstellung → Web-App
 *   3. Ausführen als: ICH (Holger)
 *   4. Zugriff: JEDER (Token schützt die Daten)
 *   5. URL kopieren → in .env.local als VITE_GAS_URL eintragen
 *
 * Nach JEDER Code-Änderung: NEUE Bereitstellung anlegen
 * und neue URL in .env.local uebernehmen!
 */

// ============================================================
// KONFIGURATION – Für andere Kunden nur diesen Block anpassen
// ============================================================
const SHEET_ID      = '11sOb8k38DPf_y_a5z5tlhyk1hnel5X70hQd_eR08h5A';
const SHEET_GID     = 902971491;
const FILTER_VALUE  = 'Liebig GmbH-ISO 9001 Aufbau-2026';
const HOURLY_RATE   = 135;
const TOKEN         = 'liebig2026xyz';

// Spalten-Indizes (0-basiert)
const COL_PROJECT      = 1;  // B
const COL_TAETIGKEIT   = 2;  // C
const COL_ZEIT         = 4;  // E
const COL_DATUM        = 5;  // F
const COL_MITARBEITER  = 11; // L
const COL_BESCHR_O     = 14; // O
const COL_BESCHR_P     = 15; // P

// ============================================================
// HAUPTFUNKTION
// ============================================================
function doGet(e) {
  try {
    // --- Token-Prüfung ---
    const token = (e && e.parameter && e.parameter.token) || '';
    if (token !== TOKEN) {
      return jsonResponse({
        status: 'error',
        message: 'Zugriff verweigert. Bitte korrekten Link verwenden.'
      });
    }

    // --- Sheet öffnen ---
    const ss = SpreadsheetApp.openById(SHEET_ID);
    let sheet = null;
    const sheets = ss.getSheets();
    for (let i = 0; i < sheets.length; i++) {
      if (sheets[i].getSheetId() === SHEET_GID) {
        sheet = sheets[i];
        break;
      }
    }
    if (!sheet) sheet = sheets[0];

    // --- Daten lesen (raw + display) ---
    const range = sheet.getDataRange();
    const values = range.getValues();
    const displayValues = range.getDisplayValues();

    const rows = [];
    let totalDecimalHours = 0;

    // Header-Zeile (i=0) überspringen
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      const disp = displayValues[i];

      // Projekt-Filter (Spalte B)
      const project = String(row[COL_PROJECT] || '').trim();
      if (project !== FILTER_VALUE) continue;

      // Zeit → Dezimal
      const zeitDisplay = String(disp[COL_ZEIT] || '').trim();
      const decimalHours = parseTimeToDecimal(row[COL_ZEIT], zeitDisplay);
      totalDecimalHours += decimalHours;

      // Datum formatieren
      const datum = formatDate(row[COL_DATUM], disp[COL_DATUM]);

      rows.push({
        datum: datum,
        datumSort: row[COL_DATUM] instanceof Date ? row[COL_DATUM].getTime() : 0,
        mitarbeiter: String(disp[COL_MITARBEITER] || ''),
        taetigkeit: String(disp[COL_TAETIGKEIT] || ''),
        beschreibungO: String(disp[COL_BESCHR_O] || ''),
        beschreibungP: String(disp[COL_BESCHR_P] || ''),
        zeit: zeitDisplay,
        zeitDecimal: decimalHours
      });
    }

    // Aufsteigend nach Datum sortieren
    rows.sort(function(a, b) { return a.datumSort - b.datumSort; });
    // Sort-Helper wieder entfernen (nicht ans Frontend ausliefern)
    rows.forEach(function(r) { delete r.datumSort; });

    const invoiceNet = totalDecimalHours * HOURLY_RATE;

    return jsonResponse({
      status: 'success',
      project: FILTER_VALUE,
      count: rows.length,
      rows: rows,
      totalHoursDecimal: round2(totalDecimalHours),
      hourlyRate: HOURLY_RATE,
      invoiceNet: round2(invoiceNet)
    });

  } catch (error) {
    console.error('Fehler in doGet:', error);
    return jsonResponse({
      status: 'error',
      message: 'Fehler beim Laden der Daten: ' + error.message
    });
  }
}

// ============================================================
// HILFSFUNKTIONEN
// ============================================================

/**
 * Wandelt einen Sheets-Zeitwert in Dezimalstunden um.
 * Bevorzugt den Display-Wert (01:30), da Timezone-robust.
 */
function parseTimeToDecimal(rawValue, displayValue) {
  if (displayValue) {
    const match = String(displayValue).trim().match(/^(\d+):(\d{1,2})(?::\d{1,2})?$/);
    if (match) {
      return parseInt(match[1], 10) + parseInt(match[2], 10) / 60;
    }
  }
  if (rawValue instanceof Date) {
    return rawValue.getHours() + rawValue.getMinutes() / 60;
  }
  if (typeof rawValue === 'number') {
    return rawValue * 24; // Sheets-Serial: 1 Tag = 1
  }
  return 0;
}

function formatDate(rawValue, displayValue) {
  if (rawValue instanceof Date) {
    return Utilities.formatDate(rawValue, Session.getScriptTimeZone(), 'dd.MM.yyyy');
  }
  return String(displayValue || rawValue || '');
}

function round2(num) {
  return Math.round(num * 100) / 100;
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ============================================================
// TEST-FUNKTION (in Apps Script-Editor manuell ausführbar)
// ============================================================
function testRun() {
  const fake = { parameter: { token: TOKEN } };
  const result = doGet(fake);
  console.log(result.getContent());
}
