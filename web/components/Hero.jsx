import { CacheField } from "./CacheField";
import { CONFIG } from "@/lib/data";

export function Hero() {
  return (
    <section
      id="top"
      className="relative flex min-h-[100dvh] flex-col justify-center overflow-hidden pt-24 pb-16"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 w-full lg:w-[64%]"
      >
        <CacheField className="absolute inset-0 opacity-45 lg:opacity-100" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--bg)_2%,color-mix(in_oklab,var(--bg)_78%,transparent)_34%,transparent_70%)]" />
        <div className="absolute inset-x-0 top-0 h-32 bg-[linear-gradient(to_bottom,var(--bg),transparent)]" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-[linear-gradient(to_top,var(--bg),transparent)]" />
      </div>

      <div className="relative mx-auto w-full max-w-[1400px] px-5 sm:px-8">
        <div className="max-w-[35rem]">
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.22em] text-accent-ink">
            Undergraduate systems project
          </p>

          <h1 className="mt-6 text-[2.6rem] font-semibold leading-[1.03] tracking-[-0.038em] text-ink sm:text-6xl lg:text-[4.1rem]">
            Can a cache learn
            <br />
            what to keep?
          </h1>

          <p className="mt-6 max-w-[42ch] text-lg leading-relaxed text-ink-2">
            I let a cache tune its own eviction rule over{" "}
            {CONFIG.totalRequests.toLocaleString("en-US")} requests. It beat LRU
            by 7.7 points.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <a
              href="#video"
              className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-on-accent transition-transform duration-200 hover:-translate-y-px active:translate-y-0 active:scale-[0.985]"
            >
              Watch the explainer
            </a>
            <a
              href="#results"
              className="rounded-full border border-line-strong px-6 py-3 text-sm font-medium text-ink transition-colors duration-200 hover:border-ink-3"
            >
              Read the results
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
