import { createStore } from './store.js';

// Mounts a component into root and returns a function that unmounts it.
// A component is { title?, state?, render, actions?, mounted? }.
export function mount(root, component, params = {}) {
  const store = createStore(component.state?.(params));
  const abort = new AbortController();

  // Replaces all markup, so input values and focus reset on state changes.
  const render = () => {
    root.innerHTML = String(component.render(store.get(), params));
  };
  const unsubscribe = store.subscribe(render);

  const dispatch = (event, element) => {
    const name = element.dataset.action;
    const action = component.actions?.[name];
    if (!action) throw new Error(`Unknown action: ${name}`);
    action({ store, event, element, params });
  };

  // Delegated to root, so listeners survive re-renders.
  root.addEventListener('click', (event) => {
    const element = event.target.closest('[data-action]:not(form)');
    if (element) dispatch(event, element);
  }, { signal: abort.signal });

  root.addEventListener('submit', (event) => {
    if (!event.target.dataset.action) return;
    event.preventDefault();
    dispatch(event, event.target);
  }, { signal: abort.signal });

  render();
  const cleanup = component.mounted?.({ root, store, params });

  return () => {
    unsubscribe();
    abort.abort();
    if (typeof cleanup === 'function') cleanup();
    root.replaceChildren();
  };
}
