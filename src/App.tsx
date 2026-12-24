import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent } from 'react';
import { ArtworkBackground, ArtworkCaption, weaponLabel } from './components/ArtworkBackground';
import { MusicPlayer } from './components/MusicPlayer';
import { TitleEmblem } from './components/TitleEmblem';
import { UtilityIcon } from './components/UtilityIcon';
import { AboutPage } from './components/AboutPage';
import { ExperiencePage } from './components/ExperiencePage';
import { BlogPage } from './components/BlogPage';
import { NotFoundPage } from './components/NotFoundPage';
import { posts, siteOrigin } from 'virtual:blog-posts';
import { experienceRoles } from './data/experience';
import { updatePageMetadata } from './data/pageMetadata';
import { site } from './data/site';
import { laser } from './weapons/laser';
import { music } from './data/music';
import { pageFor } from './data/routes';
import { useChapterNavigation } from './hooks/useChapterNavigation';
import { ChapterTransition } from './components/ChapterTransition';
import { TransitionSound } from './components/TransitionSound';

const chapters = [
  { id: 'about', label: 'About', caption: 'Meet the mortal behind the work' },
  { id: 'experience', label: 'Experience', caption: 'A record of the journey so far' },
  { id: 'blog', label: 'Blog', caption: 'Notes from the journey' },
] as const;
export default function App() {
  const { path, phase, canvasRef, goTo } = useChapterNavigation();
  const [soundEnabled, setSoundEnabled] = useState(false);
  const page = pageFor(path);
  const isAbout = page === 'about';
  const isExperience = page === 'experience';
  const isBlog = page === 'blog';
  const isMissing = page === 'not-found';
  const isContentPage = page !== 'home';
  const [weaponStage, setWeaponStage] = useState<HTMLElement | null>(null);
  const [experienceModel, setExperienceModel] = useState(experienceRoles[0].model);
  const [selected, setSelected] = useState(0);
  const menu = useRef<HTMLElement>(null);
  const pageHeading = useRef<HTMLHeadingElement>(null);
  const previousPage = useRef(page);
  const previousPhase = useRef(phase);

  useEffect(() => {
    updatePageMetadata(path, posts, siteOrigin);
  }, [path]);

  useEffect(() => {
    const wasTransitioning = previousPhase.current !== 'idle';
    previousPhase.current = phase;
    if (phase !== 'idle') return;
    if (page !== 'home') pageHeading.current?.focus({ preventScroll: true });
    else if (previousPage.current !== 'home' || wasTransitioning) {
      const previousLink = menu.current?.querySelector<HTMLAnchorElement>(`a[href="/${previousPage.current}"]`);
      const selectedLink = menu.current?.querySelector<HTMLAnchorElement>('.menu-item.selected');
      (previousLink ?? selectedLink)?.focus({ preventScroll: true });
    }
    previousPage.current = page;
  }, [page, path, phase]);

  function navigate(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    goTo(href);
  }

  function moveSelection(event: KeyboardEvent<HTMLElement>) {
    const links = menu.current?.querySelectorAll<HTMLAnchorElement>('.menu-item');
    if (!links) return;
    const current = Array.from(links).indexOf(document.activeElement as HTMLAnchorElement);
    let next: number;
    if (event.key === 'ArrowDown') next = (current + 1) % links.length;
    else if (event.key === 'ArrowUp') next = (current - 1 + links.length) % links.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = links.length - 1;
    else return;
    event.preventDefault();
    links[next].focus();
    setSelected(next);
  }

  return (
    <>
    <div className={`title-screen tartarus-screen${isContentPage ? ' about-screen' : ''}${isAbout || isExperience ? ' moonlit-screen' : ''}${isExperience ? ' experience-screen' : ''}${isBlog || isMissing ? ' blog-screen' : ''}`} inert={phase !== 'idle'} data-transition-phase={phase}>
      <ArtworkBackground stage={weaponStage} shown={isAbout ? laser : isExperience ? experienceModel : undefined} />
      <div className="screen-shade" aria-hidden="true" />
      {isAbout ? <AboutPage headingRef={pageHeading} stageRef={setWeaponStage} onReturn={event => navigate(event, '/')} /> : isExperience ? <ExperiencePage headingRef={pageHeading} stageRef={setWeaponStage} model={experienceModel} onModelChange={setExperienceModel} onReturn={event => navigate(event, '/')} /> : isBlog ? <BlogPage key={path} posts={posts} slug={path === '/blog' ? undefined : path.slice('/blog/'.length)} headingRef={pageHeading} onNavigate={navigate} /> : isMissing ? <NotFoundPage headingRef={pageHeading} onReturn={event => navigate(event, '/')} /> : <><main className="main-menu page-enter" key="home">
        <div className="title-lockup">
          <h1 aria-label={site.name}>
            <TitleEmblem>Ali</TitleEmblem>
            <span className="title-surname" aria-hidden="true">Alfridawi</span>
          </h1>
          <p className="occupation">EE &amp; Math @ UTA</p>
        </div>
        <nav ref={menu} className="menu" aria-label="Portfolio menu" onKeyDown={moveSelection}>
          {chapters.map((item, index) => (
            <a key={item.id} href={`/${item.id}`} className={`menu-item ${selected === index ? 'selected' : ''}`} onMouseEnter={() => setSelected(index)} onFocus={() => setSelected(index)} onClick={event => navigate(event, `/${item.id}`)}>
              <span className="menu-pointer" aria-hidden="true">»</span><span>{item.label}</span>
            </a>
          ))}
          <p className="menu-caption" aria-live="polite">{chapters[selected].caption}</p>
        </nav>
      </main>
      <div ref={setWeaponStage} className="weapon-stage" role="button" tabIndex={0}
        aria-label={`${weaponLabel}. Use the arrow keys to spin it and Enter to strike.`} />
      <ArtworkCaption /></>}
      <footer className="screen-footer">
        <div className="footer-tools">
          {site.profiles.map(profile => <a className="utility-link" key={profile.label} href={profile.href} target="_blank" rel="noreferrer" aria-label={profile.label} title={profile.label}><UtilityIcon name={profile.label} /></a>)}
          <a className="utility-link" href={`mailto:${site.email}`} aria-label="Email Ali" title="Email Ali"><UtilityIcon name="email" /></a>
          <MusicPlayer onPlaybackChange={setSoundEnabled} />
        </div>
      </footer>
      <p className="screen-credits">Music: <a href={music.source} target="_blank" rel="noreferrer">{music.title} — {music.artist} (incompetech.com)</a> · <a href={music.licenseUrl} target="_blank" rel="noreferrer">{music.license}</a></p>
    </div>
    <ChapterTransition canvasRef={canvasRef} phase={phase} />
    <TransitionSound enabled={soundEnabled} phase={phase} />
    </>
  );
}
