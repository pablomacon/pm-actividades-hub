const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

test('APE aparece primero y respeta el orden entre sus series', () => {
  const container = { innerHTML: '', style: {} };
  const context = {
    URL, sessionStorage: { getItem: () => null },
    document: { getElementById: id => id === 'actividadesContainer' ? container : null },
    window: { APP_CONFIG: { apiBaseUrl: '/api' }, location: { pathname: '/2026/pi/', href: 'https://example.org/2026/pi/' }, addEventListener() {} },
  };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync('shared/course-hub.js', 'utf8'), context);
  context.renderActividades([
    { id: 3, titulo: 'Otra actividad', tema: 'variables', fecha_creacion: '2030-01-01', url: '/2026/pi/', descripcion: '' },
    { id: 2, titulo: 'Serie B', tema: 'ape', orden: 2, fecha_creacion: '2026-01-01', url: '/2026/pi/ape/b/', descripcion: '' },
    { id: 1, titulo: 'Serie A', tema: 'ape', orden: 1, fecha_creacion: '2025-01-01', url: '/2026/pi/ape/a/', descripcion: '' },
  ]);
  assert.ok(container.innerHTML.indexOf('Serie A') < container.innerHTML.indexOf('Serie B'));
  assert.ok(container.innerHTML.indexOf('Serie B') < container.innerHTML.indexOf('Otra actividad'));
});
