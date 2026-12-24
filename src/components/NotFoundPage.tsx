import type { MouseEventHandler, RefObject } from 'react';

export function NotFoundPage({ headingRef, onReturn }: {
  headingRef?: RefObject<HTMLHeadingElement | null>;
  onReturn?: MouseEventHandler<HTMLAnchorElement>;
}) {
  return (
    <main className="blog-page page-enter" aria-labelledby="page-not-found">
      <a className="back-button" href="/" onClick={onReturn}><span className="return-mark" aria-hidden="true">«</span> Return to menu</a>
      <h1 id="page-not-found" ref={headingRef} tabIndex={-1}>A missing page.</h1>
      <p className="blog-deck">This page may have moved, or the address may be incomplete.</p>
    </main>
  );
}
