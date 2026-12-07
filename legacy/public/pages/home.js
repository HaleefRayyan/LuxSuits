import { html } from '../framework/html.js';

// Example page: replace the counter with real content.
export default {
  title: 'Home',
  state: () => ({ count: 0 }),
  actions: {
    increment: ({ store }) => store.set({ count: store.get().count + 1 }),
  },
  render: (state) => html`
    <h1>Welcome to LuxSuits</h1>
    <p>Edit <code>public/pages/home.js</code> to change this page.</p>
    <button type="button" data-action="increment">Clicks: ${state.count}</button>
  `,
};
