const issuesUrl = "https://github.com/itsKaviya/Cuisinex-A-Recipie-AI-App/issues/new";
const contactEmail = import.meta.env.VITE_CONTACT_EMAIL;
const contactUrl = contactEmail ? `mailto:${contactEmail}` : issuesUrl;
const feedbackUrl = contactEmail
  ? `mailto:${contactEmail}?subject=${encodeURIComponent("CuisiNex feedback")}`
  : issuesUrl;

export default function Footer() {
  return (
    <footer id="site-footer" className="mt-12 border-t border-ink/10 bg-white/70">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-9 sm:grid-cols-[1fr_auto] sm:items-start sm:px-8">
        <div id="footer-about" className="max-w-xl">
          <a href="/" className="text-base font-bold tracking-tight text-ink">CuisiNex</a>
          <p className="mt-2 text-sm leading-6 text-ink/60">
            A calmer way to keep track of your ingredients, discover recipes, and make the most of what you have.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-ink/65">
          <a href="#footer-about" className="hover:text-basil">About</a>
          <a
            href={contactUrl}
            target={contactEmail ? undefined : "_blank"}
            rel={contactEmail ? undefined : "noreferrer"}
            className="hover:text-basil"
          >
            Contact
          </a>
          <a
            href={feedbackUrl}
            target={contactEmail ? undefined : "_blank"}
            rel={contactEmail ? undefined : "noreferrer"}
            className="hover:text-basil"
          >
            Feedback
          </a>
          <a href="/login" className="hover:text-basil">Sign in</a>
        </nav>
        <p className="text-xs text-ink/45 sm:col-span-2">© {new Date().getFullYear()} CuisiNex</p>
      </div>
    </footer>
  );
}
