import { createRouter } from './framework/router.js';
import home from './pages/home.js';
import about from './pages/about.js';
import notFound from './pages/not-found.js';

createRouter({
  root: document.querySelector('#app'),
  siteName: 'LuxSuits',
  routes: { '/': home, '/about': about },
  notFound,
}).start();
