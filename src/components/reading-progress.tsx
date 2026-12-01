/**
 * A gilded hairline pinned to the top of the viewport on long-form posts.
 * The page's scroll timeline draws it (prose.css), so scrolling never runs
 * script or re-renders React; browsers without scroll timelines show none.
 */
export function ReadingProgress() {
  return (
    <div aria-hidden="true" className="reading-progress-track print:hidden">
      <div className="reading-progress-bar" />
    </div>
  );
}
