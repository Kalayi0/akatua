/** Just the wordmark. The kente stripe under it is Akatua's mark. The page
 * follows the phone's light or dark setting, so there is no toggle. */
export function Header() {
  return (
    <header className="relative z-20 bg-night text-on-night">
      <div className="mx-auto flex max-w-6xl items-center px-4 py-4 sm:px-6">
        <a href="#top" className="press inline-block" aria-label="Akatua, home">
          <span className="block font-display text-2xl leading-none font-extrabold tracking-[-0.02em]">akatua</span>
          <span className="kente mt-1.5 block rounded-full" style={{ height: 3 }} aria-hidden="true" />
        </a>
      </div>
    </header>
  );
}
