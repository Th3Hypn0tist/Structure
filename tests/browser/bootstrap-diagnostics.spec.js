import { expect, test } from '@playwright/test';

async function readStructureErrors(page) {
  return page.evaluate(async () => {
    try {
      const module = await import('/static/ui_shell.js');
      return Array.isArray(module.StructureErrorLog)
        ? module.StructureErrorLog.map(item => ({ ...item }))
        : [];
    } catch (error) {
      return [{
        type: 'diagnostic_import_error',
        message: error?.message ?? String(error),
        stack: error?.stack ?? '',
      }];
    }
  });
}

test('Structure browser bootstrap reaches starter scene or reports the real failure', async ({ page, browserName }) => {
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', error => {
    pageErrors.push({ message: error.message, stack: error.stack ?? '' });
  });
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  await page.goto('/');

  try {
    await expect(page.locator('#status')).toContainText('starter scene loaded', { timeout: 5_000 });
  } catch (error) {
    const status = await page.locator('#status').textContent().catch(() => null);
    const structureErrors = await readStructureErrors(page).catch(diagnosticError => [{
      type: 'diagnostic_read_error',
      message: diagnosticError?.message ?? String(diagnosticError),
      stack: diagnosticError?.stack ?? '',
    }]);
    throw new Error([
      `STRUCTURE_BOOTSTRAP_DIAGNOSTIC browser=${browserName}`,
      `status=${JSON.stringify(status)}`,
      `page_errors=${JSON.stringify(pageErrors, null, 2)}`,
      `console_errors=${JSON.stringify(consoleErrors, null, 2)}`,
      `structure_errors=${JSON.stringify(structureErrors, null, 2)}`,
      `original_assertion=${error?.message ?? String(error)}`,
    ].join('\n'));
  }
});
