const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const VERSIONS = {
    1: { dir: 'Version_1', html: 'Calculator.html', js: 'Calculator.js' },
    2: { dir: 'Version_2', html: 'c.html', js: 'c.js' }
};

const ROOT = path.resolve(__dirname, '..', '..');

// Loads a calculator script into a fresh JSDOM document.
// The scripts are plain browser scripts with no exports, so they are required
// (to keep them instrumented for coverage) while `document` and `window` are
// pointed at the fresh DOM. The returned handle drives them through real UI
// events, which is the only public surface they expose.
function loadCalculator(version) {
    const spec = VERSIONS[version];
    if (!spec) throw new Error(`unknown calculator version: ${version}`);

    const html = fs.readFileSync(path.join(ROOT, spec.dir, spec.html), 'utf8');
    const dom = new JSDOM(html, { url: 'http://localhost/' });
    const { window } = dom;
    const { document } = window;

    const previous = { window: global.window, document: global.document };
    global.window = window;
    global.document = document;
    try {
        jest.isolateModules(() => {
            require(path.join(ROOT, spec.dir, spec.js));
        });
    } finally {
        global.window = previous.window;
        global.document = previous.document;
    }

    const byAction = action => {
        const btn = document.querySelector(`button[data-action="${action}"]`);
        if (!btn) throw new Error(`no button with data-action="${action}"`);
        return btn;
    };
    const byValue = value => {
        const btn = document.querySelector(`button[data-value="${value}"]`);
        if (!btn) throw new Error(`no button with data-value="${value}"`);
        return btn;
    };

    return {
        window,
        document,
        // Clicks the buttons for each character of a literal expression.
        input(text) {
            for (const ch of text) byValue(ch).click();
            return this;
        },
        press(action) {
            byAction(action).click();
            return this;
        },
        click(selector) {
            const el = document.querySelector(selector);
            if (!el) throw new Error(`no element matching ${selector}`);
            el.click();
            return this;
        },
        key(k) {
            window.dispatchEvent(new window.KeyboardEvent('keydown', { key: k, bubbles: true }));
            return this;
        },
        setDegrees(on) {
            const toggle = document.getElementById('degToggle');
            toggle.checked = on;
            toggle.dispatchEvent(new window.Event('change'));
            return this;
        },
        get expression() {
            return document.getElementById('expression').textContent;
        },
        get result() {
            return document.getElementById('result').textContent;
        },
        get historyEntries() {
            return [...document.querySelectorAll('#historyList li')].map(li => li.textContent);
        },
        get historyVisible() {
            return document.getElementById('historyContainer').style.display === 'block';
        }
    };
}

module.exports = { loadCalculator };
