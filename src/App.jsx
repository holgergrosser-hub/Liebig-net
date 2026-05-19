import { useEffect, useState } from 'react';
import './App.css';

// ============================================================
// KONFIGURATION
// GAS-URL wird ueber Vite-Umgebungsvariablen konfiguriert.
// ============================================================
const GAS_URL = (import.meta.env.VITE_GAS_URL || '').trim();
const CONFIG_ERROR = 'Die App ist noch nicht konfiguriert. Bitte VITE_GAS_URL setzen.';
const REQUEST_TIMEOUT_MS = 15000;

// ============================================================
// HILFSFUNKTIONEN
// ============================================================
function getToken() {
  const params = new URLSearchParams(window.location.search);
  return params.get('token') || '';
}

function formatHours(decimal) {
  return new Intl.NumberFormat('de-DE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(decimal);
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR'
  }).format(amount);
}

function getAdminHints(errorMessage) {
  const hasToken = Boolean(getToken());
  const gasHost = GAS_URL ? new URL(GAS_URL).host : 'nicht gesetzt';

  return [
    `Backend-Host: ${gasHost}`,
    `Token in URL: ${hasToken ? 'ja' : 'nein'}`,
    `VITE_GAS_URL gesetzt: ${GAS_URL ? 'ja' : 'nein'}`,
    `Letzter Fehler: ${errorMessage || 'unbekannt'}`
  ];
}

function getReadableErrorMessage(error) {
  if (error && typeof error.message === 'string' && error.message.trim()) {
    return error.message.trim();
  }

  const fallbackText = String(error || '').trim();
  if (fallbackText && fallbackText !== '[object Object]') {
    return fallbackText;
  }

  return 'Netzwerkfehler beim Abruf des Backends.';
}

// ============================================================
// KOMPONENTE
// ============================================================
export default function App() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [data, setData] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setLoading(true);
    setError(null);

    if (!GAS_URL) {
      setError(CONFIG_ERROR);
      setLoading(false);
      return;
    }

    const token = getToken();
    if (!token) {
      setError('Kein Zugriffs-Token in der URL. Bitte den vollständigen Link mit ?token=... verwenden.');
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort('timeout'), REQUEST_TIMEOUT_MS);
    const url = `${GAS_URL}?token=${encodeURIComponent(token)}`;

    async function loadData() {
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const json = await res.json();
        if (json.status !== 'success') {
          setError(json.message || 'Unbekannter Fehler beim Laden der Daten.');
          return;
        }

        setData({
          ...json,
          rows: Array.isArray(json.rows) ? json.rows : []
        });
      } catch (err) {
        if (err.name === 'AbortError') {
          const timeoutMessage = controller.signal.reason === 'timeout'
            ? `Zeitüberschreitung nach ${Math.round(REQUEST_TIMEOUT_MS / 1000)} Sekunden beim Abruf des Backends.`
            : 'Der Abruf wurde abgebrochen.';
          setError(timeoutMessage);
        } else {
          setError('Verbindungsfehler: ' + getReadableErrorMessage(err));
        }
      } finally {
        window.clearTimeout(timeoutId);
        if (!controller.signal.aborted) {
          setLoading(false);
        } else {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [reloadKey]);

  const canRetry = Boolean(GAS_URL) && Boolean(getToken()) && error !== CONFIG_ERROR;
  const adminHints = error ? getAdminHints(error) : [];

  if (loading) {
    return (
      <div className="container">
        <div className="state-box">
          <div className="spinner"></div>
          <p>Lade Zeitauswertung…</p>
          <p className="state-subtext">Der erste Abruf aus Google Apps Script kann ein paar Sekunden dauern.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container">
        <header className="app-header">
          <div className="brand">
            <h1>QM-Guru</h1>
            <span className="brand-tag">Zeitauswertung</span>
          </div>
        </header>
        <div className="state-box state-error">
          <h2>Zugriff nicht möglich</h2>
          <p>{error}</p>
          {!GAS_URL ? <p className="muted">Erwartete Umgebungsvariable: VITE_GAS_URL</p> : null}
          {canRetry ? (
            <div className="state-actions">
              <button className="action-button" type="button" onClick={() => setReloadKey(current => current + 1)}>
                Erneut versuchen
              </button>
            </div>
          ) : null}
          <details className="admin-details">
            <summary>Technischer Hinweis fuer Admins</summary>
            <p className="muted">Pruefen Sie Deployment-Zugriff, Token-Link und ob die Apps-Script-Web-App direkt im Browser JSON liefert.</p>
            <ul className="admin-list">
              {adminHints.map(hint => (
                <li key={hint}>{hint}</li>
              ))}
            </ul>
          </details>
          <p className="muted">Bei Fragen wenden Sie sich an Holger Grosser · QM-Dienstleistungen</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <header className="app-header">
        <div className="brand">
          <h1>QM-Guru</h1>
          <span className="brand-tag">Zeitauswertung</span>
        </div>
        <div className="project-title">{data.project}</div>
      </header>

      <section className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Arbeitszeit Gesamt</div>
          <div className="kpi-value">{formatHours(data.totalHoursDecimal)} <span className="kpi-unit">Std</span></div>
          <div className="kpi-sub">{data.count} Einträge erfasst</div>
        </div>
        <div className="kpi-card kpi-card-primary">
          <div className="kpi-label">Rechnungsbetrag</div>
          <div className="kpi-value">{formatCurrency(data.invoiceNet)}</div>
          <div className="kpi-sub">netto · {formatCurrency(data.hourlyRate)} / Std · zzgl. MwSt</div>
        </div>
      </section>

      <section className="table-wrapper">
        {data.rows.length === 0 ? (
          <div className="state-box">
            <p>Für dieses Projekt sind noch keine Zeiten erfasst.</p>
          </div>
        ) : (
          <table className="time-table">
            <thead>
              <tr>
                <th>Datum</th>
                <th>Mitarbeiter</th>
                <th>Tätigkeit</th>
                <th>Beschreibung</th>
                <th>Details</th>
                <th className="num">Zeit</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row, i) => (
                <tr key={i}>
                  <td className="nowrap">{row.datum}</td>
                  <td className="nowrap">{row.mitarbeiter}</td>
                  <td>{row.taetigkeit}</td>
                  <td>{row.beschreibungO}</td>
                  <td>{row.beschreibungP}</td>
                  <td className="num">{row.zeit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <footer className="app-footer">
        <strong>QM-Dienstleistungen</strong> · Holger Grosser · qm-guru.de<br />
        Stand: {new Date().toLocaleDateString('de-DE')}
      </footer>
    </div>
  );
}
