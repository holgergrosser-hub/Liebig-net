# Liebig GmbH · Zeitauswertung

Web-App zur Anzeige der Projektzeiten für **Liebig GmbH – ISO 9001 Aufbau 2026**.

- Frontend: React + Vite, deployed auf Netlify
- Backend: Google Apps Script Web App (liest Google Sheet)
- Zugriffsschutz: Token in URL (`?token=liebig2026xyz`)
- Build-Tooling: Vite 8, daher lokal und auf Netlify mit **Node.js 20+** ausfuehren

---

## 🚀 Schnellstart (für VS Code)

### 1. Projekt klonen / öffnen

```bash
cd ~/Projekte
# Wenn als ZIP heruntergeladen: entpacken, dann
cd liebig-zeitauswertung
code .
```

### 2. Dependencies installieren

```bash
npm install
```

Voraussetzung: **Node.js 20+**

### 3. Google Apps Script Backend einrichten

1. Öffne **https://script.google.com** → neues Projekt
2. Inhalt von `apps-script/Code.gs` einfügen, speichern
3. **Ausführen → testRun** → einmalig Berechtigungen erteilen
4. **Bereitstellen → Neue Bereitstellung → Web-App**
   - Beschreibung: `Liebig Zeitauswertung v1`
   - Ausführen als: **Ich**
   - Zugriff: **Jeder**
5. Web-App-URL kopieren

### 4. Frontend mit Backend verbinden

Im Projekt eine `.env.local` anlegen und die Web-App-URL eintragen:

```bash
VITE_GAS_URL=https://script.google.com/macros/s/DEINE_DEPLOYMENT_ID/exec
```

### 5. Lokal testen

```bash
npm run dev
```

Öffne dann **http://localhost:5173/?token=liebig2026xyz**

### 6. Auf GitHub pushen

```bash
git init
git add .
git commit -m "Initial commit: Liebig Zeitauswertung"
gh repo create liebig-zeitauswertung --private --source=. --push
```

Oder manuell auf github.com Repo anlegen und:

```bash
git remote add origin https://github.com/DEIN_USER/liebig-zeitauswertung.git
git branch -M main
git push -u origin main
```

### 7. Auf Netlify deployen

1. https://app.netlify.com → **Add new site → Import from Git**
2. Repo `liebig-zeitauswertung` auswählen
3. Build-Settings: werden automatisch aus `netlify.toml` gelesen
4. **Deploy site**
5. (Optional) Custom Domain einrichten, z.B. `liebig.qm-guru.de`

### 8. Link an Kunde senden

```
https://liebig-zeitauswertung.netlify.app/?token=liebig2026xyz
```

bzw. mit Custom Domain.

---

## 🔧 Für anderen Kunden klonen

1. GitHub-Repo forken oder neu anlegen (z.B. `mueller-zeitauswertung`)
2. In `apps-script/Code.gs` nur diese 4 Konstanten ändern:
   ```javascript
   const SHEET_ID     = '...';      // ggf. gleiches Sheet
   const FILTER_VALUE = 'Mueller GmbH-ISO 14001-2026';
   const HOURLY_RATE  = 135;        // oder anderer Satz
   const TOKEN        = 'mueller2026abc';
   ```
3. Neues Apps Script Web-App deployen → neue URL kopieren
4. In `.env.local` neue `VITE_GAS_URL` eintragen
5. Neuen Netlify-Site erstellen, Link an Kunde

---

## 📊 Datenstruktur Google Sheet

Tab-ID: `902971491`

| Spalte | Inhalt              | Verwendung                            |
|--------|---------------------|---------------------------------------|
| B      | Projekt             | Filter (`Liebig GmbH-ISO 9001 ...`)   |
| C      | Tätigkeit           | Anzeige in Tabelle                    |
| E      | Zeit (HH:MM)        | Summe + Rechnungsberechnung           |
| F      | Datum               | Anzeige als dd.MM.JJJJ                |
| L      | Mitarbeiter         | Anzeige in Tabelle                    |
| O      | Beschreibung        | Anzeige in Tabelle                    |
| P      | Details             | Anzeige in Tabelle                    |

---

## ⚠️ Wichtige Hinweise

- **Apps Script** nach JEDER Code-Änderung neu deployen + `VITE_GAS_URL` im Frontend updaten
- **Token** nicht in öffentliche Repos pushen (für sensible Tokens `.env` verwenden)
- **Sheet-Berechtigung**: Beim ersten Apps-Script-Aufruf muss Holger die Berechtigung erteilen
- **Stundensatz** ist netto; im Frontend wird "zzgl. MwSt" angezeigt
