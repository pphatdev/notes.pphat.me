import type { Metadata } from "next";
import { GradientTitle } from "@/components/gradient-title";
import { OPEN_GRAPH } from "@/lib/seo";

const DESCRIPTION =
  "Open your bookmarks, today's tasks and quick notes in every new tab. A free extension for Chrome, Edge, Brave and Firefox, installed without a browser store.";

export const metadata: Metadata = {
  title: "New tab extension",
  description: DESCRIPTION,
  alternates: { canonical: "/extension" },
  openGraph: { ...OPEN_GRAPH, url: "/extension", title: "Index new tab extension", description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: "Index new tab extension", description: DESCRIPTION, images: ["/og.png"] },
};

/** Built by `pnpm ext:zip` on every deploy (see package.json) from the extension/ folder. */
const DOWNLOAD = "/downloads/notes-newtab-extension.zip";

const CHROMIUM_STEPS = [
  <>Download the extension and unzip it into a folder you&apos;ll keep (the browser loads it from there).</>,
  <>
    Open <kbd>chrome://extensions</kbd> (Edge: <kbd>edge://extensions</kbd>, Brave: <kbd>brave://extensions</kbd>).
  </>,
  <>
    Turn on <strong>Developer mode</strong>, click <strong>Load unpacked</strong> and pick the unzipped folder.
  </>,
  <>Open a new tab. If the browser asks whether to keep the new tab page, choose to keep it.</>,
];

/**
 * How to install the new tab extension without a browser store: a download from this
 * site plus "Load unpacked". Plain server-rendered page, the same signed in or out.
 */
export default function ExtensionPage() {
  return (
    <main className="max-w-2xl space-y-10">
      <header className="space-y-3">
        <p className="eyebrow">Browser extension</p>
        <h1 className="type-display">
          <GradientTitle text="Open Index in every new tab" />
        </h1>
        <p className="text-on-surface-variant">
          A tiny extension that opens this app whenever you open a new tab. Install it straight from here: no
          Chrome Web Store, no account.
        </p>
        <a href={DOWNLOAD} download className="btn-primary">
          Download the extension (.zip)
        </a>
      </header>

      <section aria-labelledby="chromium-heading" className="space-y-3">
        <h2 id="chromium-heading" className="type-headline">
          Chrome, Edge and Brave
        </h2>
        <ol className="space-y-3">
          {CHROMIUM_STEPS.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span aria-hidden="true" className="type-mono mt-0.5 text-primary">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <p className="type-body-sm text-muted">
          Updates: download the new zip, replace the folder&apos;s contents, then click the reload icon on the
          extension&apos;s card. Some browsers remind you now and then that a developer-mode extension is on;
          that&apos;s expected.
        </p>
      </section>

      <section aria-labelledby="firefox-heading" className="space-y-3">
        <h2 id="firefox-heading" className="type-headline">
          Firefox
        </h2>
        <p>
          Open <kbd>about:debugging#/runtime/this-firefox</kbd>, click <strong>Load Temporary Add-on</strong> and pick{" "}
          <code>manifest.json</code> in the unzipped folder.
        </p>
        <p className="type-body-sm text-muted">
          Regular Firefox removes temporary add-ons when it restarts, and only installs signed add-ons for good.
          Firefox Developer Edition and Nightly can keep it: set <code>xpinstall.signatures.required</code> to{" "}
          <code>false</code> in <kbd>about:config</kbd>, rename the zip to <code>.xpi</code>, then use{" "}
          <strong>Install Add-on From File</strong> in <kbd>about:addons</kbd>.
        </p>
      </section>

      <section aria-labelledby="options-heading" className="space-y-3">
        <h2 id="options-heading" className="type-headline">
          Options
        </h2>
        <p>
          The extension&apos;s options let you open another address in new tabs, for example{" "}
          <code>http://localhost:3001</code> while developing. It only asks for storage permission, to remember
          that address.
        </p>
      </section>
    </main>
  );
}
