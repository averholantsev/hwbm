import studio from '../assets/studio.jpg';

/** Студия на фоне + виньетка для читаемости текста. */
export function Studio() {
  return (
    <>
      <div className="studio" style={{ backgroundImage: `url(${studio})` }} aria-hidden />
      <div className="studio-vignette" aria-hidden />
    </>
  );
}
