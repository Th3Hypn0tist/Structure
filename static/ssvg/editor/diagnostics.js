import { SDOM } from '../../webgui/sdom.js';

// Structure editor diagnostics and in-browser smoke tests.
//
// This module is deliberately projection-neutral. It observes editor failures,
// formats reports and runs isolated projection smoke tests through callbacks.
// It must not own Structure/CW semantics, rendering rules or interaction state.

export class EditorDiagnostics {
  constructor(editor, {
    enabled = true,
    createTestEditor,
    projectionRegistry,
    model,
  } = {}) {
    this.editor = editor;
    this.enabled = enabled === true;
    this.createTestEditor = createTestEditor;
    this.projectionRegistry = projectionRegistry;
    this.model = model;
    this.errorLog = [];
    this.errorButton = null;
    this.globalErrorHandlers = null;
  }

  attachErrorButton(button) {
    this.errorButton = button ?? null;
    this.updateErrorButton();
  }

  installGlobalErrorCapture() {
    if (!this.enabled || this.globalErrorHandlers) return;

    const onError = event => {
      this.captureError(
        event.error ?? new Error(event.message || 'window error'),
        'window.error',
        {
          filename: event.filename ?? null,
          lineno: event.lineno ?? null,
          colno: event.colno ?? null,
        },
      );
    };
    const onUnhandledRejection = event => {
      const reason = event.reason instanceof Error
        ? event.reason
        : new Error(typeof event.reason === 'string'
          ? event.reason
          : JSON.stringify(event.reason ?? null));
      this.captureError(reason, 'unhandledrejection');
    };

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);
    this.globalErrorHandlers = { onError, onUnhandledRejection };
  }

  captureError(error, context = 'runtime', details = {}) {
    if (!this.enabled) return null;
    const normalized = error instanceof Error ? error : new Error(String(error ?? 'Unknown error'));
    const entry = {
      timestamp: new Date().toISOString(),
      context: String(context),
      message: normalized.message || String(normalized),
      stack: normalized.stack ?? null,
      details: structuredClone(details ?? {}),
    };
    this.errorLog.push(entry);
    if (this.errorLog.length > 200) this.errorLog.splice(0, this.errorLog.length - 200);
    this.updateErrorButton();
    return entry;
  }

  updateErrorButton() {
    if (!this.errorButton) return;
    const count = this.errorLog.length;
    this.errorButton.textContent = `Errors (${count})`;
    this.errorButton.classList.toggle('has-errors', count > 0);
  }

  formatErrorReport() {
    const lines = [
      'STRUCTURE ERROR REPORT',
      `generated: ${new Date().toISOString()}`,
      `url: ${window.location.href}`,
      `user_agent: ${navigator.userAgent}`,
      `error_count: ${this.errorLog.length}`,
      '',
    ];

    if (!this.errorLog.length) {
      lines.push('No captured errors.');
      return lines.join('\n');
    }

    this.errorLog.forEach((entry, index) => {
      lines.push(
        `[${index + 1}] ${entry.timestamp} ${entry.context}`,
        `message: ${entry.message}`,
      );
      const detailEntries = Object.entries(entry.details ?? {})
        .filter(([, value]) => value != null && value !== '');
      for (const [key, value] of detailEntries) lines.push(`${key}: ${value}`);
      if (entry.stack) lines.push('', entry.stack);
      lines.push('', '');
    });
    return lines.join('\n').trimEnd();
  }

  async copyText(text) {
    const value = String(text ?? '');
    try {
      await navigator.clipboard.writeText(value);
      this.editor.setStatus('report copied to clipboard');
      return true;
    } catch {
      const fallback = SDOM.textarea({
        value,
        attrs: { readonly: '' },
      });
      fallback.style.position = 'fixed';
      fallback.style.left = '-10000px';
      document.body.append(fallback);
      fallback.select();
      const copied = document.execCommand?.('copy') === true;
      fallback.remove();
      this.editor.setStatus(copied ? 'report copied to clipboard' : 'copy failed · select report manually');
      return copied;
    }
  }

  openTextReport(title, report) {
    const text = String(report ?? '');
    this.editor.openContextMenu({
      id: 'diagnostic-report',
      kind: 'form',
      title,
      fields: [{
        id: 'report',
        label: 'Report',
        type: 'textarea',
        value: text,
        rows: 24,
      }],
      submitLabel: 'Copy report',
      cancelLabel: 'Close',
      onSubmit: values => {
        void this.copyText(values.report);
        return true;
      },
    });
  }

  openErrorReport() {
    this.openTextReport(
      `Structure errors (${this.errorLog.length})`,
      this.formatErrorReport(),
    );
  }

  isolatedProjectionSmokeTest(descriptor) {
    const host = document.createElement('div');
    host.className = 'ssvg-browser-test-host';
    host.setAttribute('aria-hidden', 'true');
    document.body.append(host);

    try {
      const testEditor = this.createTestEditor(host);
      const projection = testEditor.addProjection(descriptor.id, { x: 0, y: 0 });
      if (!projection) throw new Error('addProjection returned null');
      if (!projection.root_ref) throw new Error('projection.root_ref missing');
      if (!this.model.index(testEditor.document).has(projection.root_ref)) {
        throw new Error(`root_ref does not resolve: ${projection.root_ref}`);
      }

      testEditor.computeGeometry();
      testEditor.render();

      const renderedRecords = testEditor.world.querySelectorAll(
        '[data-item-ref],[data-box-ref]',
      ).length;
      if (renderedRecords < 1) {
        throw new Error('render produced no semantic elements');
      }

      return {
        id: descriptor.id,
        ok: true,
        rendered_records: renderedRecords,
      };
    } finally {
      host.remove();
    }
  }

  runBrowserTests() {
    const started = performance.now();
    const results = [];

    for (const descriptor of this.projectionRegistry.list()) {
      try {
        results.push(this.isolatedProjectionSmokeTest(descriptor));
      } catch (error) {
        this.captureError(error, `browser_test:${descriptor.id}`);
        results.push({
          id: descriptor.id,
          ok: false,
          message: error?.message ?? String(error),
          stack: error?.stack ?? null,
        });
      }
    }

    try {
      const host = document.createElement('div');
      host.className = 'ssvg-browser-test-host';
      host.setAttribute('aria-hidden', 'true');
      document.body.append(host);
      try {
        const testEditor = this.createTestEditor(host);
        this.projectionRegistry.list().forEach((descriptor, index) => {
          testEditor.addProjection(descriptor.id, {
            x: (index % 3) * 520,
            y: Math.floor(index / 3) * 360,
          });
        });
        testEditor.computeGeometry();
        testEditor.render();
        if (testEditor.document.projections.length !== this.projectionRegistry.list().length) {
          throw new Error('combined workspace lost one or more projections');
        }
        results.push({
          id: 'combined_workspace',
          ok: true,
          rendered_records: testEditor.world.querySelectorAll(
            '[data-item-ref],[data-box-ref]',
          ).length,
        });
      } finally {
        host.remove();
      }
    } catch (error) {
      this.captureError(error, 'browser_test:combined_workspace');
      results.push({
        id: 'combined_workspace',
        ok: false,
        message: error?.message ?? String(error),
        stack: error?.stack ?? null,
      });
    }

    const passed = results.filter(result => result.ok).length;
    const failed = results.length - passed;
    const duration = Math.round(performance.now() - started);

    const lines = [
      'STRUCTURE BROWSER TEST REPORT',
      `generated: ${new Date().toISOString()}`,
      `url: ${window.location.href}`,
      `user_agent: ${navigator.userAgent}`,
      `result: ${failed === 0 ? 'PASS' : 'FAIL'}`,
      `passed: ${passed}`,
      `failed: ${failed}`,
      `duration_ms: ${duration}`,
      '',
    ];

    for (const result of results) {
      lines.push(
        `[${result.ok ? 'PASS' : 'FAIL'}] ${result.id}`
        + (result.rendered_records != null ? ` · rendered=${result.rendered_records}` : ''),
      );
      if (!result.ok) {
        lines.push(`message: ${result.message}`);
        if (result.stack) lines.push(result.stack);
      }
      lines.push('');
    }

    const report = lines.join('\n').trimEnd();
    this.openTextReport(
      `Browser tests · ${passed}/${results.length} passed`,
      report,
    );
    this.editor.setStatus(
      failed === 0
        ? `browser tests passed · ${passed}/${results.length}`
        : `browser tests failed · ${failed} failure(s) · open Errors for details`,
    );
    return { passed, failed, results, report };
  }
}
