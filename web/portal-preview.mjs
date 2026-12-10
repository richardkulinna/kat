import { brandAccents, hexToRgb, hslToRgb, rgbToHex, rgbToHsl } from './color-math.mjs';
import { scaleSizes, trackWidth } from './values.mjs';

const demo = document.querySelector('[data-portal-preview]');

if (demo) {
  const tabs = [...demo.querySelectorAll('[data-demo-tab]')];
  const panels = [...demo.querySelectorAll('[data-demo-panel]')];
  const activateTab = (next, focus = false) => {
    tabs.forEach((tab, index) => {
      tab.setAttribute('aria-selected', String(index === next));
      tab.tabIndex = index === next ? 0 : -1;
      panels[index].hidden = index !== next;
    });
    if (focus) tabs[next].focus();
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activateTab(index));
    tab.addEventListener('keydown', event => {
      const next = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      activateTab(next, true);
    });
  });
  document.querySelector('[data-portal-demo-nav]')?.addEventListener('click', () => {
    tabs.find(tab => tab.getAttribute('aria-selected') === 'true')?.focus({ preventScroll: true });
  });

  const text = demo.querySelector('.portal-demo-document');
  const title = text.querySelector('h2');
  const paragraph = text.querySelector('p');
  const defaults = [title.textContent, paragraph.textContent];
  const formatting = [...demo.querySelectorAll('.portal-demo-controls [aria-pressed]')];
  const ink = demo.querySelector('#demo-write-ink');
  const applyFormatting = () => {
    text.style.setProperty('--demo-ink', ink.value);
    paragraph.style.fontWeight = formatting[0].getAttribute('aria-pressed') === 'true' ? '700' : '';
    paragraph.style.fontStyle = formatting[1].getAttribute('aria-pressed') === 'true' ? 'italic' : '';
  };
  for (const action of formatting) {
    action.addEventListener('click', () => {
      action.setAttribute('aria-pressed', String(action.getAttribute('aria-pressed') !== 'true'));
      applyFormatting();
    });
  }
  text.addEventListener('keydown', event => {
    if (event.altKey || !(event.ctrlKey || event.metaKey)) return;
    const action = { b: formatting[0], i: formatting[1] }[event.key.toLowerCase()];
    if (action) {
      event.preventDefault();
      action.click();
    }
  });
  ink.addEventListener('input', applyFormatting);
  demo.querySelector('.portal-demo-reset').addEventListener('click', () => {
    [title.textContent, paragraph.textContent] = defaults;
    for (const action of formatting) action.setAttribute('aria-pressed', 'false');
    ink.value = ink.defaultValue;
    applyFormatting();
  });

  const color = demo.querySelector('#demo-colors-base');
  const swatches = [...demo.querySelectorAll('.portal-demo-swatches > span')];
  const updateSwatches = () => {
    const base = rgbToHsl(hexToRgb(color.value));
    const { candidates } = brandAccents(base);
    [base, ...candidates].forEach((value, index) => {
      const hex = rgbToHex(hslToRgb(value));
      swatches[index].style.setProperty('--swatch', hex);
      swatches[index].querySelector('output').value = hex;
    });
  };
  color.addEventListener('input', updateSwatches);
  updateSwatches();

  const baseSize = demo.querySelector('#demo-base-size');
  const textScale = [...demo.querySelectorAll('.portal-demo-scale p')];
  const updateType = () => {
    const value = Number(baseSize.value);
    const sizes = scaleSizes(value, 1.25);
    for (let index = 0; index < textScale.length; index += 1) {
      textScale[index].style.fontSize = sizes[[4, 2, 1][index]] + 'px';
    }
    demo.querySelector('output[for="demo-base-size"]').value = value + ' px';
  };
  baseSize.addEventListener('input', updateType);
  updateType();

  const columns = demo.querySelector('#demo-columns');
  const grid = demo.querySelector('.portal-demo-grid');
  const updateGrid = () => {
    const count = Number(columns.value);
    const width = 640;
    const track = trackWidth(width, count, 18, 24);
    grid.style.setProperty('--grid-track', 100 * track / width + '%');
    grid.setAttribute('aria-label', 'Raster mit ' + count + ' Spalten');
    grid.replaceChildren(...Array.from({ length: count }, () => document.createElement('span')));
    demo.querySelector('output[for="demo-columns"]').value = count;
  };
  columns.addEventListener('input', updateGrid);
  updateGrid();

  demo.hidden = false;
}
