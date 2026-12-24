import type { MouseEventHandler, RefObject } from 'react';
import { site } from '../data/site';
import { laser } from '../weapons/laser';

const caladan = 'https://github.com/oakb1ack/caladan';
const currently = [
  { label: 'Researching', value: 'Mathematical modeling for human health', detail: 'NSF RTG at UTA' },
  { label: 'Working on', value: 'Caladan', detail: 'Laser modeling in Python', href: caladan },
  { label: 'Watching', value: 'Hunter × Hunter' },
] as const;

/** Shares the menu's lettering and colours. The background draws the laser over the stage. */
export function AboutPage({ headingRef, stageRef, onReturn }: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  stageRef: (stage: HTMLElement | null) => void;
  onReturn: MouseEventHandler<HTMLAnchorElement>;
}) {
  return (
    <main className="about-page page-enter" aria-labelledby="about-name">
      <a className="back-button" href="/" onClick={onReturn}><span className="about-return-mark" aria-hidden="true">«</span> Return to menu</a>
      <div className="about-opening">
        <h1 id="about-name" ref={headingRef} tabIndex={-1} aria-label={`About ${site.name}`}>
          <span className="title-emblem" aria-hidden="true">
            <span className="logo-slice logo-top">About</span>
            <span className="logo-slice logo-middle">About</span>
            <span className="logo-slice logo-bottom">About</span>
          </span>
          <span className="title-surname" aria-hidden="true">{site.name}</span>
        </h1>
        <p className="occupation">Mathematics &amp; Electrical Engineering</p>
        <p className="about-intro">I’m Ali. I study mathematics and electrical engineering at the University of Texas at Arlington.</p>
        <p className="about-interests">I got into both because I wanted to work on cool projects. Right now that’s Caladan, an open-source Python library I’m building to model photonic crystal lasers.</p>
      </div>
      <div className="about-model">
        <div ref={stageRef} className="weapon-stage" role="button" tabIndex={0}
          aria-label="A photonic crystal laser. Use the arrow keys to spin it and Enter to fire." />
        <div className="about-model-caption">
          <p className="artwork-location">{laser.name}</p>
          <p className="artwork-epithet">{laser.epithet}</p>
          <p className="artwork-hint">Drag to spin, tap to fire</p>
        </div>
      </div>
      <div className="about-now">
        <section aria-labelledby="about-currently-title">
          <h2 id="about-currently-title" className="sr-only">Currently</h2>
          <dl className="about-currently">
            {currently.map(item => (
              <div key={item.label}>
                <dt>{item.label}</dt>
                <dd>
                  {'href' in item
                    ? <a href={item.href} target="_blank" rel="noreferrer">{item.value}<span className="sr-only"> on GitHub (opens in a new tab)</span></a>
                    : item.value}
                  {'detail' in item && <span className="about-detail">{item.detail}</span>}
                </dd>
              </div>
            ))}
          </dl>
          <p className="about-updated">Updated <time dateTime="2026-12">December 2026</time></p>
        </section>
        <div className="about-actions">
          <a className="menu-item" href={site.resumeHref} target="_blank" rel="noreferrer"><span className="menu-pointer" aria-hidden="true">»</span>Read my résumé<span className="sr-only"> (PDF, opens in a new tab)</span></a>
          <a className="menu-item" href={`mailto:${site.email}`}><span className="menu-pointer" aria-hidden="true">»</span>Say hello</a>
        </div>
      </div>
    </main>
  );
}
