import { Link } from "react-router-dom";
import Logo from "./Logo";
import Skyline from "./Skyline";

// Sign-in / sign-up shell: one rounded card that fits the screen. The left
// panel is deliberately sparse (logo, a title, one sentence) with a soft
// cloud-shaped edge into the form; the buildings drawing rises from the
// bottom only. On phones the left panel is hidden and the form fills the card.
function CloudEdge() {
  return (
    <svg viewBox="0 0 70 600" preserveAspectRatio="none" className="absolute inset-y-0 -right-px h-full w-14 xl:w-16" aria-hidden="true">
      <path fill="#fff" opacity=".18" d="M70 0V600H20C-2 560 40 530 18 490C-4 450 38 420 14 380C-8 340 36 310 12 270C-10 230 34 200 10 160C-12 120 30 90 12 50C4 30 12 14 22 0Z" />
      <path fill="#fff" opacity=".4" d="M70 0V600H34C14 565 52 540 32 500C12 460 50 432 28 392C8 352 48 322 26 282C6 242 46 212 24 172C4 132 44 102 26 62C18 40 26 16 34 0Z" />
      <path fill="#fff" d="M70 0V600H48C32 570 62 548 46 512C30 476 60 450 44 414C28 378 58 352 42 316C26 280 56 254 40 218C24 182 54 156 40 120C26 84 54 60 44 30C40 18 44 8 48 0Z" />
    </svg>
  );
}

export default function AuthShell({
  heading,
  subheading,
  children,
  sideTitle = "Build with confidence",
  showTerms = true,
  sideText = "Cost estimates, building plans, verified experts and properties for Rwanda, in one place.",
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-concrete-100 p-4 sm:p-6">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-lg bg-white shadow-xl ring-1 ring-slate-200 lg:grid-cols-[0.9fr_1.1fr]">
        {/* Left: logo, title, short description */}
        <div className="relative hidden flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-ink-900 to-ink-700 px-10 py-14 text-center text-white lg:flex">
          <div className="absolute inset-x-0 bottom-0 h-[48%]">
            <Skyline variant={0} className="text-white/20" />
          </div>
          <CloudEdge />
          <div className="relative z-10 pr-8">
            <Link to="/" aria-label="CivilBridge home" className="inline-block">
              <Logo tone="light" heightClass="h-9" />
            </Link>
            <h2 className="mt-10 font-display text-2xl font-medium leading-snug xl:text-3xl">{sideTitle}</h2>
            <p className="mx-auto mt-3 max-w-[16rem] text-sm font-light leading-relaxed text-white/80">{sideText}</p>
          </div>
        </div>

        {/* Right: the form */}
        <div className="flex flex-col justify-center px-6 py-6 sm:px-10">
          <Link to="/" aria-label="CivilBridge home" className="mb-6 inline-block lg:hidden">
            <Logo tone="dark" />
          </Link>
          <h1 className="font-display text-2xl font-medium text-ink-900">{heading}</h1>
          <p className="mt-1 text-sm text-slate-500">{subheading}</p>

          <div className="mt-5">{children}</div>

          {showTerms && (
          <p className="mt-5 text-center text-xs text-slate-400">
            By continuing, you agree to our{" "}
            <Link to="/terms" className="font-semibold text-slate-500 underline hover:text-ink-900">Terms of Service</Link>{" "}
            and{" "}
            <Link to="/privacy" className="font-semibold text-slate-500 underline hover:text-ink-900">Privacy Policy</Link>.
          </p>
          )}
        </div>
      </div>
    </div>
  );
}
