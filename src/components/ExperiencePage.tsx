import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { MouseEventHandler, RefObject } from 'react';
import { artwork } from '../data/artwork';
import { experience, experienceRoles } from '../data/experience';
import { site } from '../data/site';
import type { Weapon } from '../weapons/mesh';
import { TitleEmblem } from './TitleEmblem';

// Matches the two-column layout in index.css, with enough height left for a model.
const roomForModel = matchMedia('(min-width: 1001px) and (min-height: 660px)');
function watchRoom(onChange: () => void) {
  roomForModel.addEventListener('change', onChange);
  return () => roomForModel.removeEventListener('change', onChange);
}

/** Shares the menu's lettering and colours. On wide screens the opening stays put while the record scrolls, with a model of the role being read. */
export function ExperiencePage({ headingRef, stageRef, model, onModelChange, onReturn }: {
  headingRef: RefObject<HTMLHeadingElement | null>;
  stageRef: (stage: HTMLElement | null) => void;
  model: Weapon;
  onModelChange: (model: Weapon) => void;
  onReturn: MouseEventHandler<HTMLAnchorElement>;
}) {
  const showModel = useSyncExternalStore(watchRoom, () => roomForModel.matches);
  const record = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showModel) return;
    function follow() {
      const roles = Array.from(record.current?.querySelectorAll('.experience-role') ?? []);
      let current = roles.findIndex(role => role.matches(':hover'));
      if (current < 0) {
        // The reading line moves down the screen with the page, so the first and last roles both get their turn.
        const line = innerHeight * scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
        current = Math.max(0, roles.filter(role => role.getBoundingClientRect().top <= line).length - 1);
      }
      onModelChange(experienceRoles[current].model);
    }
    follow();
    window.addEventListener('scroll', follow, { passive: true });
    return () => window.removeEventListener('scroll', follow);
  }, [showModel, onModelChange]);

  return (
    <main className="experience-page page-enter" aria-labelledby="experience-heading">
      <div className="experience-opening">
        <a className="back-button" href="/" onClick={onReturn}><span className="return-mark" aria-hidden="true">«</span> Return to menu</a>
        <h1 id="experience-heading" ref={headingRef} tabIndex={-1} aria-label="Experience">
          <TitleEmblem>Experience</TitleEmblem>
        </h1>
        <p className="experience-intro">I spent summer 2026 building monitoring tools at IBM. Now I do research at UTA, in photonics and population modeling.</p>
        <div className="page-actions">
          <a className="menu-item" href={site.resumeHref} target="_blank" rel="noreferrer"><span className="menu-pointer" aria-hidden="true">»</span>Read my résumé<span className="sr-only"> (PDF, opens in a new tab)</span></a>
        </div>
        {showModel && <div className="experience-model">
          <div ref={stageRef} className="weapon-stage" role="button" tabIndex={0}
            aria-label={`${model.name}. Use the arrow keys to spin it and Enter to strike.`} />
          <div className="model-caption">
            <p className="artwork-location">{model.name}</p>
            <p className="artwork-epithet">{model.epithet}</p>
            <p className="artwork-hint">{artwork.hint}</p>
          </div>
        </div>}
      </div>
      <div ref={record} className="experience-record">
        {experience.map(group => (
          <section key={group.id} aria-labelledby={`experience-${group.id}`}>
            <h2 id={`experience-${group.id}`} className="occupation">{group.label}</h2>
            {group.organizations.map(organization => (
              <article key={organization.id} className="experience-organization" aria-labelledby={`experience-${organization.id}`}>
                <header>
                  <h3 id={`experience-${organization.id}`}>{organization.name}</h3>
                  {organization.fullName && <p>{organization.fullName}</p>}
                </header>
                {organization.roles.map(role => (
                  <div key={role.title} className={`experience-role${showModel && role.model === model ? ' current' : ''}`} onPointerEnter={() => onModelChange(role.model)}>
                    <h4><span className="menu-pointer" aria-hidden="true">»</span>{role.title}</h4>
                    {role.period && <p className="experience-period">{role.period}</p>}
                    <p className="experience-description">{role.description}</p>
                    <ul className="experience-tools" aria-label="Tools and topics">
                      {role.tools.map(tool => <li key={tool}>{tool}</li>)}
                    </ul>
                  </div>
                ))}
              </article>
            ))}
          </section>
        ))}
      </div>
    </main>
  );
}
