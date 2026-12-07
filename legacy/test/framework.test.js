import test from 'node:test';
import assert from 'node:assert/strict';
import { html } from '../public/framework/html.js';
import { createStore } from '../public/framework/store.js';
import { matchRoute } from '../public/framework/router.js';

test('html escapes values but not nested templates', () => {
  assert.equal(String(html`<p>${'<b>"&'}</p>`), '<p>&lt;b&gt;&quot;&amp;</p>');
  assert.equal(
    String(html`<ul>${[1, 2].map((n) => html`<li>${n}</li>`)}</ul>`),
    '<ul><li>1</li><li>2</li></ul>',
  );
  assert.equal(String(html`${0}${null}${false}`), '0');
});

test('store merges changes and notifies until unsubscribed', () => {
  const store = createStore({ a: 1 });
  const seen = [];
  const stop = store.subscribe((s) => seen.push(s));
  store.set({ b: 2 });
  stop();
  store.set({ b: 3 });
  assert.deepEqual(seen, [{ a: 1, b: 2 }]);
});

test('routes match exact paths and params', () => {
  assert.deepEqual(matchRoute('/', '/'), {});
  assert.deepEqual(matchRoute('/suits/:id', '/suits/a%20b'), { id: 'a b' });
  assert.deepEqual(matchRoute('/suits/:id', '/suits/%'), { id: '%' });
  assert.equal(matchRoute('/about', '/'), null);
});
