import { mount } from './component.js';

const split = (path) => path.split('/').filter(Boolean);

function decode(part) {
  try { return decodeURIComponent(part); } catch { return part; }
}

// Returns the params if path matches pattern ('/suits/:id'), otherwise null.
export function matchRoute(pattern, path) {
  const want = split(pattern);
  const have = split(path);
  if (want.length !== have.length) return null;
  const params = {};
  for (let i = 0; i < want.length; i++) {
    if (want[i].startsWith(':')) params[want[i].slice(1)] = decode(have[i]);
    else if (want[i] !== have[i]) return null;
  }
  return params;
}

// Hash router (#/about): works on any static host without rewrite rules.
// Routes are tried in order, so list specific ones before :param ones.
export function createRouter({ root, routes, notFound, siteName }) {
  let unmount;

  function navigate() {
    const path = location.hash.slice(1).split('?')[0] || '/';
    let page = notFound;
    let params = {};
    for (const [pattern, candidate] of Object.entries(routes)) {
      const match = matchRoute(pattern, path);
      if (match) {
        page = candidate;
        params = match;
        break;
      }
    }

    unmount?.();
    unmount = undefined;
    document.title = page.title ? `${page.title} | ${siteName}` : siteName;
    document.querySelectorAll('nav a[href^="#/"]').forEach((link) => {
      if (link.hash === `#${path}`) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    unmount = mount(root, page, params);
    window.scrollTo(0, 0);
  }

  return {
    start() {
      window.addEventListener('hashchange', navigate);
      navigate();
    },
  };
}
