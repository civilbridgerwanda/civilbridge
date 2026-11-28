import { Link } from "react-router-dom";
import { Facebook, Instagram, Linkedin, Phone, MapPin, Share2 } from "lucide-react";
import Logo from "./Logo";
import NewsletterSignup from "./NewsletterSignup";

function XIcon(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

const columns = [
  {
    heading: "Platform",
    links: [
      { label: "Services", to: "/services" },
      { label: "Plans Library", to: "/plans" },
      { label: "Cost Estimator", to: "/estimator" },
      { label: "Marketplace", to: "/marketplace" },
      { label: "AI Studio", to: "/ai-studio" },
      { label: "Pricing", to: "/pricing" },
    ],
  },
  {
    heading: "Resources",
    links: [
      { label: "Documentation", to: "/docs" },
      { label: "Help Center", to: "/help" },
      { label: "Expert Directory", to: "/experts" },
      { label: "Join as an expert", to: "/join-as-expert" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About Us", to: "/about" },
      { label: "Contact", to: "/contact" },
      { label: "Privacy Policy", to: "/privacy" },
      { label: "Terms of Service", to: "/terms" },
    ],
  },
];

const socials = [
  { Icon: Facebook, href: "https://www.facebook.com/profile.php?id=61592466209501", label: "Facebook" },
  { Icon: XIcon, href: "https://x.com/CivilBridgeRw", label: "X (Twitter)" },
  { Icon: Instagram, href: "https://www.instagram.com/civil.bridge?utm_source=qr&stkn=MWVrNHJoNnoyZmVydw==", label: "Instagram" },
  {
    Icon: Linkedin,
    href: "https://www.linkedin.com/in/civil-bridge-417023438?utm_source=share_via&utm_content=profile&utm_medium=member_android",
    label: "LinkedIn",
  },
];

export default function Footer() {
  return (
    <footer>
      {/* Contact band overlapping the top of the footer */}
      <div className="relative z-10 -mb-12" style={{ background: "linear-gradient(to bottom, #0c2d6b 50%, #071a3f 50%)" }}>
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid gap-6 rounded-sm bg-accent-500 p-7 text-ink-900 shadow-lg md:grid-cols-3">
          <div className="flex items-start gap-4">
            <Phone className="mt-1 h-7 w-7 shrink-0" strokeWidth={1.5} />
            <div>
              <p className="font-display text-lg font-medium">Contacts</p>
              <a href="https://wa.me/25078995646" className="block text-sm hover:underline">WhatsApp: +250 78995646</a>
              <a href="mailto:hello@civil-bridge.com" className="block text-sm hover:underline">hello@civil-bridge.com</a>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <MapPin className="mt-1 h-7 w-7 shrink-0" strokeWidth={1.5} />
            <div>
              <p className="font-display text-lg font-medium">Address</p>
              <p className="text-sm">Kigali, Rwanda</p>
              <p className="text-sm">We reply within one business day</p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <Share2 className="mt-1 h-7 w-7 shrink-0" strokeWidth={1.5} />
            <div>
              <p className="font-display text-lg font-medium">Follow us</p>
              <div className="mt-2 flex gap-2">
                {socials.map(({ Icon, href, label }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-ink-900 transition-colors hover:bg-ink-900 hover:text-white">
                    <Icon className="h-4 w-4" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>

      <div className="bg-ink-950 pt-24 text-slate-300">
        <div className="mx-auto max-w-6xl px-6 pb-12">
          <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div>
              <Link to="/" aria-label="CivilBridge home">
                <Logo tone="light" heightClass="h-9" />
              </Link>
              <p className="mt-4 max-w-xs text-[13px] font-light leading-6 text-slate-300">
                Cost estimates, building plans, verified experts and property listings for Rwanda, in one place.
              </p>
              <div className="mt-6 max-w-xs">
                <NewsletterSignup />
              </div>
            </div>

            {columns.map((col) => (
              <div key={col.heading}>
                <h3 className="font-display text-[17px] font-medium text-white">{col.heading}</h3>
                <ul className="mt-5 space-y-2.5 text-[13px] font-light">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link to={link.to} className="text-slate-300 transition-colors hover:text-accent-400">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 py-5 text-[13px] font-light text-slate-400 sm:flex-row sm:justify-between">
            <span>© {new Date().getFullYear()} CivilBridge. All rights reserved.</span>
            <span>Made for Rwanda and East Africa.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
