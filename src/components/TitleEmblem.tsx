/** The menu's carved lettering: one word cut into three offset slices. Name the heading itself for screen readers. */
export function TitleEmblem({ children }: { children: string }) {
  return (
    <span className="title-emblem" aria-hidden="true">
      <span className="logo-slice logo-top">{children}</span>
      <span className="logo-slice logo-middle">{children}</span>
      <span className="logo-slice logo-bottom">{children}</span>
    </span>
  );
}
