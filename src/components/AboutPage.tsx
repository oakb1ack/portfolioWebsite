import type { MouseEventHandler, RefObject } from 'react';
import { site } from '../data/site';
import { CodexDivider, CrimsonBranch } from './ExperienceOrnaments';
import { Pendulum } from './Pendulum';

const currently = [
  { label: 'Researching', value: 'Mathematical modeling for human health', detail: 'NSF RTG at UTA' },
  { label: 'Up next', value: 'Hardware engineering internship', detail: 'IBM' },
  { label: 'Working on', value: 'Personal projects' },
  { label: 'Watching', value: 'Vinland Saga' },
] as const;

export function AboutPage({ headingRef, onReturn }: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  onReturn: MouseEventHandler<HTMLAnchorElement>;
}) {
  return (
    <main className="experience-page about-page page-enter" aria-labelledby="about-name">
      <a className="back-button" href="/" onClick={onReturn}><span className="experience-return-mark" aria-hidden="true">«</span> Return to menu</a>
      <div className="about-layout">
        <article className="about-text">
          <header className="experience-heading">
            <div className="experience-title">
              <CrimsonBranch />
              <h1 id="about-name" ref={headingRef} tabIndex={-1}>{site.name}</h1>
            </div>
            <p className="about-studies">Mathematics &amp; Electrical Engineering</p>
          </header>
          <p className="about-intro">I’m Ali. I study mathematics and electrical engineering at the University of Texas at Arlington.</p>
          <p className="about-interests">I’m interested in how mathematical models connect to physical systems, and in building reliable software around those ideas.</p>
          <CodexDivider />
          <section className="about-currently" aria-labelledby="about-currently-title">
            <div className="about-currently-heading">
              <h2 id="about-currently-title">Currently</h2>
              <span>Updated <time dateTime="2026-10">October 2026</time></span>
            </div>
            <dl>
              {currently.map(item => (
                <div key={item.label}>
                  <dt>{item.label}</dt>
                  <dd>{item.value}{'detail' in item && <span>{item.detail}</span>}</dd>
                </div>
              ))}
            </dl>
          </section>
          <div className="about-actions">
            <a className="about-resume" href={site.resumeHref} target="_blank" rel="noreferrer">Read my résumé</a>
            <a className="about-hello" href={`mailto:${site.email}`}>Say hello</a>
          </div>
        </article>
        <Pendulum />
      </div>
    </main>
  );
}
