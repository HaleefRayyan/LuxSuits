'use client';

import { useEffect, useRef } from 'react';

// Shows an email's HTML in a sandboxed frame (no scripts, links do not
// navigate), sized to its content.
export function EmailFrame({ html, width, title }) {
  const frame = useRef(null);
  const fit = () => {
    const doc = frame.current?.contentDocument;
    if (doc?.body) frame.current.style.height = `${doc.body.scrollHeight}px`;
  };
  // The frame can finish loading before hydration, when onLoad has not run;
  // images inside it load later and change its height.
  useEffect(() => {
    fit();
    const doc = frame.current?.contentDocument;
    const images = [...(doc?.images ?? [])];
    images.forEach((img) => img.addEventListener('load', fit));
    return () => images.forEach((img) => img.removeEventListener('load', fit));
  });
  return (
    <iframe ref={frame} key={`${width}${html.length}`} className="email-frame" title={title} srcDoc={html}
      sandbox="allow-same-origin" style={{ width }} onLoad={fit} />
  );
}
