// Fail-safe Structure error report viewer.
// Diagnostics must remain readable even when the Clipboard API is unavailable.
import { SDOM } from './webgui/sdom.js';
import { StructureErrorLog } from './ui_shell.js';

const errorButton = document.querySelector('#errorReportButton');
if (!errorButton) throw new Error('required DOM element missing: #errorReportButton');

const reportArea = SDOM.textarea({
  id: 'errorReportText',
  rows: 28,
  readOnly: true,
  spellcheck: false,
});
const copyState = SDOM.h('small', {
  id: 'errorReportCopyState',
  className: 'muted',
  text: 'Report is selectable even if clipboard access is unavailable.',
});
const copyButton = SDOM.button('Copy report', { id: 'copyErrorReport' });
const closeButton = SDOM.button('Close', { id: 'closeErrorReport' });
const popup = SDOM.dialog({
  id: 'errorReportPopup',
  title: 'Structure Error Report',
  children: [
    reportArea,
    copyState,
    SDOM.row([copyButton, closeButton], { className: 'popup-buttons' }),
  ],
});
document.body.appendChild(popup);

function normalizeText(value) {
  if (value == null) return '';
  return String(value);
}

function errorReportText() {
  const lines = [
    'STRUCTURE ERROR REPORT',
    `generated: ${new Date().toISOString()}`,
    `url: ${location.href}`,
    `user_agent: ${navigator.userAgent}`,
    `error_count: ${StructureErrorLog.length}`,
    '',
  ];
  StructureErrorLog.forEach((error, index) => {
    lines.push(`[${index + 1}] ${normalizeText(error.timestamp)} ${normalizeText(error.type)}`);
    lines.push(`message: ${normalizeText(error.message)}`);
    if (error.source) lines.push(`source: ${normalizeText(error.source)}:${error.line ?? 0}:${error.column ?? 0}`);
    if (error.stack) lines.push(`stack:\n${normalizeText(error.stack)}`);
    lines.push('');
  });
  return lines.join('\n');
}

function selectReport() {
  reportArea.focus();
  reportArea.select();
  reportArea.setSelectionRange(0, reportArea.value.length);
}

function showReport() {
  reportArea.value = errorReportText();
  copyState.textContent = 'Report is selectable even if clipboard access is unavailable.';
  popup.hidden = false;
  selectReport();
}

async function copyReport() {
  reportArea.value = errorReportText();

  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(reportArea.value);
      copyState.textContent = `Copied ${StructureErrorLog.length} captured error(s).`;
      return;
    } catch (_) {
      // Clipboard access is optional UI capability; report selection remains available.
    }
  }

  selectReport();
  copyState.textContent = 'Clipboard unavailable. Report selected: press Ctrl+C.';
}

errorButton.title = 'Open captured Structure errors';
errorButton.addEventListener('click', event => {
  event.preventDefault();
  showReport();
});

copyButton.addEventListener('click', () => {
  copyReport();
});
closeButton.addEventListener('click', () => {
  popup.hidden = true;
});
popup.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    event.preventDefault();
    popup.hidden = true;
  }
});

export { errorReportText, showReport };
