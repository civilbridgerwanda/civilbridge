import { Helmet } from "react-helmet-async";

const SITE_NAME = "CivilBridge";
const SITE_URL = "https://civil-bridge.com"; // real domain, not deployed/DNS'd yet
const DEFAULT_IMAGE = `${SITE_URL}/logo.png`;

/**
 * Drop this at the top of any page to set its title, meta description,
 * canonical URL, and Open Graph / Twitter card tags. Search engines and
 * link-preview crawlers (WhatsApp, Facebook, X, LinkedIn) all read these.
 */
export default function Seo({ title, description, path = "/", image = DEFAULT_IMAGE, noindex = false, type = "website", jsonLd }) {
  const fullTitle = title ? `${title} | ${SITE_NAME}` : `${SITE_NAME} — Build Smarter. Build Better. Build in Rwanda.`;
  const url = `${SITE_URL}${path}`;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large"} />
      <link rel="canonical" href={url} />

      <meta property="og:type" content={type} />
      <meta property="og:locale" content="en_RW" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={image} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={image} />
      {jsonLd && <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>}
    </Helmet>
  );
}
