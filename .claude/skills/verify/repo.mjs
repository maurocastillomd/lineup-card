// What /verify runs in this repo. The runner is verify.mjs.
export default {
  setup: [{ missing: '.venv', run: "python3 -m venv .venv && .venv/bin/pip install -q -e '.[dev]'" }],
  checks: [
    // The two package tests print PDFs with Google Chrome on the Mac. Without it they fail, with or without your change.
    { name: 'engine tests', run: '.venv/bin/python -m pytest -q', count: /(\d+) failed/ },
    { name: 'card tests', run: 'node --test tests/web/*.test.mjs' },
    { name: 'rebuild the demo site', run: '.venv/bin/python scripts/build_site.py', build: true },
  ],
  app: {
    run: 'python3 -m http.server {port} --bind 127.0.0.1 --directory web',
    pages: ['/', '/card.html'],
    settle: 800,
    attempts: {
      'the card says the data is made up': async ({ page, go }) => {
        await go('/');
        return /fictional|invented|made[- ]up/i.test(await page.locator('body').innerText()) ? '' : 'the made-up data label is missing';
      },
      'a data file fails to load': async ({ page, go, errors }) => {
        await page.route('**/data/**', r => r.abort());
        await go('/'); errors();
        return (await page.locator('body').innerText()).trim().length > 40 ? '' : 'the page is blank when its data is missing';
      },
    },
  },
};
