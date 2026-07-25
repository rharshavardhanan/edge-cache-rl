"use client";

import { MoonIcon, SunIcon } from "@phosphor-icons/react/dist/ssr";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "#video", label: "Explainer" },
  { href: "#method", label: "Method" },
  { href: "#results", label: "Results" },
  { href: "#sizes", label: "Sizes" },
  { href: "#limits", label: "Limits" },
  { href: "#uses", label: "Uses" },
  { href: "#refs", label: "References" },
];

export function Nav() {
  const [dark, setDark] = useState(true);

  useEffect(() => {
    setDark(document.documentElement.dataset.theme !== "light");
  }, []);

  const toggle = () => {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("ecrl-theme", next);
    } catch {
    }
    setDark(!dark);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-40 h-16 border-b border-line/70 bg-bg/72 backdrop-blur-xl backdrop-saturate-150">
      <nav className="mx-auto flex h-full max-w-[1400px] items-center gap-6 px-5 sm:px-8">
        <a
          href="#top"
          className="shrink-0 text-[0.95rem] font-semibold tracking-tight text-ink"
        >
          Edge Cache RL
        </a>

        <ul className="ml-auto hidden items-center gap-6 lg:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                className="text-sm text-ink-2 transition-colors duration-200 hover:text-ink"
              >
                {l.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-2 lg:ml-0">
          <button
            type="button"
            onClick={toggle}
            aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
            className="grid size-9 place-items-center rounded-full border border-line text-ink-2 transition-colors duration-200 hover:border-line-strong hover:text-ink"
          >
            {dark ? <SunIcon size={17} /> : <MoonIcon size={17} />}
          </button>
          <a
            href="https://github.com/rharshavardhanan/edge-cache-rl"
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-bg transition-opacity duration-200 hover:opacity-88"
          >
            Source
          </a>
        </div>
      </nav>
    </header>
  );
}
