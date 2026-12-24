import { useEffect } from 'react';
import type { MouseEvent, RefObject } from 'react';
import { blogDate, blogPath } from '../data/blog.ts';
import type { BlogPost } from '../data/blog.ts';
import { TitleEmblem } from './TitleEmblem.tsx';

interface BlogPageProps {
  posts: BlogPost[];
  slug?: string;
  headingRef?: RefObject<HTMLHeadingElement | null>;
  onNavigate?: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
}

function BackLink({ href, onNavigate, children }: { href: string; onNavigate: BlogPageProps['onNavigate']; children: string }) {
  return <a className="back-button" href={href} onClick={event => onNavigate?.(event, href)}><span className="return-mark" aria-hidden="true">«</span> {children}</a>;
}

/** One plain column: a way back, the title, a line about the post, its date and the text. */
function BlogArticle({ post, headingRef, onNavigate }: { post: BlogPost } & Pick<BlogPageProps, 'headingRef' | 'onNavigate'>) {
  const descriptionHtml = `<p>${post.description.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</p>`;
  // Left out when it would only repeat the text, or when there is no text yet.
  const showDescription = !['', descriptionHtml].includes(post.html.trim());

  // The text arrives after the browser has already looked for the link's section.
  useEffect(() => {
    if (!window.location.hash) return;
    try { document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView(); } catch { /* Not a valid address. */ }
  }, []);

  return (
    <main className="blog-page page-enter">
      <BackLink href="/blog" onNavigate={onNavigate}>All notes</BackLink>
      <article aria-labelledby="blog-heading">
        <h1 id="blog-heading" ref={headingRef} tabIndex={-1}>{post.title}</h1>
        {showDescription && <p className="blog-deck">{post.description}</p>}
        <p className="blog-meta">
          <time dateTime={post.date}>{blogDate(post.date)}</time>
          {post.draft && <span className="blog-draft">Draft preview</span>}
        </p>
        <div className="blog-prose" dangerouslySetInnerHTML={{ __html: post.html }} />
      </article>
    </main>
  );
}

function MissingArticle({ headingRef, onNavigate }: Pick<BlogPageProps, 'headingRef' | 'onNavigate'>) {
  return (
    <main className="blog-page page-enter" aria-labelledby="blog-heading">
      <BackLink href="/blog" onNavigate={onNavigate}>Browse all notes</BackLink>
      <h1 id="blog-heading" ref={headingRef} tabIndex={-1}>A missing page.</h1>
      <p className="blog-deck">This article may have moved, or the link may be incomplete.</p>
    </main>
  );
}

/** The title on one side and plain links to every post on the other. */
function BlogIndex({ posts, headingRef, onNavigate }: Omit<BlogPageProps, 'slug'>) {
  return (
    <main className="blog-page blog-index page-enter" aria-labelledby="blog-heading">
      <div>
        <BackLink href="/" onNavigate={onNavigate}>Return to menu</BackLink>
        <h1 id="blog-heading" ref={headingRef} tabIndex={-1} aria-label="Blog"><TitleEmblem>Blog</TitleEmblem></h1>
      </div>
      {posts.length ? <ul className="blog-list">
        {posts.map(post => (
          <li key={post.slug}>
            <a href={blogPath(post.slug)} onClick={event => onNavigate?.(event, blogPath(post.slug))}>{post.title}</a>
            <p className="blog-meta">
              <time dateTime={post.date}>{blogDate(post.date)}</time>
              {post.draft && <span className="blog-draft">Draft preview</span>}
            </p>
          </li>
        ))}
      </ul> : <p className="blog-list">No notes yet. New ones will appear here.</p>}
    </main>
  );
}

export function BlogPage({ posts, slug, ...props }: BlogPageProps) {
  if (!slug) return <BlogIndex posts={posts} {...props} />;
  const post = posts.find(item => item.slug === slug);
  return post ? <BlogArticle key={slug} post={post} {...props} /> : <MissingArticle {...props} />;
}
