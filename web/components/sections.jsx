import {
  ArrowUpRightIcon,
  BracketsCurlyIcon,
  DownloadSimpleIcon,
  WarningDiamondIcon,
} from "@phosphor-icons/react/dist/ssr";
import { ExplainerPlayer } from "./ExplainerPlayer";
import { LatencyScale, SeedTable, WorkloadBar } from "./charts";
import { HitRateChart } from "./HitRateChart";
import { DecaySweep, ScoreTermBars } from "./Findings";
import { SizeTradeoff } from "./SizeTradeoff";
import { Counter, Meter, Reveal } from "./ui";
import {
  AS_RL_ACTIONS,
  CONFIG,
  FINAL_STATE,
  MEANS,
  RL_VS_LFU_GAP,
  WORKLOAD_DETAIL,
} from "@/lib/data";
import { APPLICATIONS, FUTURE, LIMITATIONS, POLICIES } from "@/lib/content";
import { REFERENCES, REF_GROUPS } from "@/lib/refs";
import findings from "@/lib/findings.json";
import sizeAware from "@/lib/size_aware.json";

const Section = ({ id, children, className = "" }) => (
  <section id={id} className={`py-24 sm:py-32 ${className}`}>
    <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8">{children}</div>
  </section>
);

const H2 = ({ children }) => (
  <h2 className="max-w-[20ch] text-3xl font-semibold leading-[1.08] tracking-[-0.03em] text-ink sm:text-5xl">
    {children}
  </h2>
);

const Lede = ({ children }) => (
  <p className="mt-5 max-w-[62ch] text-lg leading-relaxed text-ink-2">
    {children}
  </p>
);

export function ResultStrip() {
  const gapVsLru = MEANS.adaptiveRl.hitRate - MEANS.lru.hitRate;
  const latencySaved = MEANS.lru.latency - MEANS.adaptiveRl.latency;

  return (
    <Section className="border-y border-line bg-sunken">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-20">
        <Reveal>
          <p className="text-sm text-ink-2">
            Mean cumulative hit rate, Adaptive-RL, across both seeds
          </p>
          <div className="mt-3 flex items-end gap-4">
            <span className="text-[4.2rem] font-semibold leading-none tracking-[-0.04em] text-ink sm:text-[5.5rem]">
              <Counter to={MEANS.adaptiveRl.hitRate * 100} decimals={2} suffix="%" />
            </span>
          </div>
          <p className="mt-5 max-w-[42ch] text-ink-2">
            Against{" "}
            <span className="tnum text-ink">
              {(MEANS.lru.hitRate * 100).toFixed(2)}%
            </span>{" "}
            for LRU and{" "}
            <span className="tnum text-ink">
              {(MEANS.lfu.hitRate * 100).toFixed(2)}%
            </span>{" "}
            for LFU on identical request streams, with the same cache size and
            the same seeds.
          </p>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="flex flex-col gap-5">
            <Meter
              label="LFU"
              footnote="least frequently used"
              value={MEANS.lfu.hitRate}
              max={0.5}
              color="var(--s-lfu)"
              display={`${(MEANS.lfu.hitRate * 100).toFixed(2)}%`}
            />
            <Meter
              label="LRU"
              footnote="least recently used"
              value={MEANS.lru.hitRate}
              max={0.5}
              color="var(--s-lru)"
              display={`${(MEANS.lru.hitRate * 100).toFixed(2)}%`}
              delay={0.08}
            />
            <Meter
              label="Adaptive-RL"
              footnote="learned weights"
              value={MEANS.adaptiveRl.hitRate}
              max={0.5}
              color="var(--s-rl)"
              display={`${(MEANS.adaptiveRl.hitRate * 100).toFixed(2)}%`}
              emphasis
              delay={0.16}
            />

            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-5 border-t border-line pt-6 sm:grid-cols-3">
              {[
                {
                  k: "Gain over LRU",
                  v: `+${(gapVsLru * 100).toFixed(1)} pp`,
                },
                {
                  k: "Latency saved",
                  v: `${latencySaved.toFixed(1)} ms`,
                },
                {
                  k: "Requests per run",
                  v: CONFIG.totalRequests.toLocaleString("en-US"),
                },
              ].map((s) => (
                <div key={s.k}>
                  <dt className="text-xs text-ink-3">{s.k}</dt>
                  <dd className="tnum mt-1 text-xl font-semibold text-ink">
                    {s.v}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}

export function VideoSection() {
  return (
    <Section id="video">
      <Reveal>
        <H2>The whole project in forty six seconds</H2>
        <Lede>
          This is a Remotion composition playing live in the page rather than an
          exported file, so it is the same code that{" "}
          <code className="rounded bg-raised px-1.5 py-0.5 font-mono text-[0.85em] text-ink">
            npx remotion render
          </code>{" "}
          would turn into an mp4.
        </Lede>
      </Reveal>
      <Reveal delay={0.12} className="mt-12">
        <ExplainerPlayer />
      </Reveal>
      <Reveal delay={0.16} className="mt-6">
        <a
          href="/explainer.mp4"
          download
          className="inline-flex items-center gap-2 text-sm font-medium text-ink-2 transition-colors duration-200 hover:text-ink"
        >
          <DownloadSimpleIcon size={16} weight="bold" aria-hidden />
          Download the rendered mp4
        </a>
      </Reveal>
    </Section>
  );
}

export function ProblemSection() {
  return (
    <Section id="problem" className="border-t border-line">
      <div className="grid gap-14 lg:grid-cols-2 lg:items-center lg:gap-24">
        <Reveal>
          <H2>Every cache miss is a decision you already made</H2>
          <Lede>
            The cache holds {CONFIG.cacheCapacity} items out of{" "}
            {CONFIG.numContents.toLocaleString("en-US")}. It fills up in the
            first second and stays full forever. From then on, admitting
            anything new means throwing something else out.
          </Lede>
          <Lede>
            A hit costs {CONFIG.hitLatencyMs} ms. A miss costs{" "}
            {CONFIG.missLatencyMs} ms. The eviction rule is the only lever, and
            it gets pulled {CONFIG.totalRequests.toLocaleString("en-US")} times
            per run.
          </Lede>
        </Reveal>

        <Reveal delay={0.12}>
          <div className="rounded-tile border border-line bg-raised p-6 sm:p-8">
            <div className="flex items-center gap-2 text-ink-3">
              <BracketsCurlyIcon size={16} weight="bold" />
              <span className="font-mono text-[0.7rem] uppercase tracking-[0.16em]">
                src/cache_simulator.py
              </span>
            </div>
            <pre className="mt-5 overflow-x-auto font-mono text-[0.78rem] leading-[1.85] text-ink-2 sm:text-[0.86rem]">
              <code>{`if content_id in self.cache:
    self.total_hits += 1
    latency = ${CONFIG.hitLatencyMs}.0
else:
    self.total_misses += 1
    latency = ${CONFIG.missLatencyMs}.0

    `}<span className="text-ink">{`if len(self.cache) >= self.capacity:
        evict_id = policy.evict(
            self.cache, self.current_time
        )
        del self.cache[evict_id]`}</span>{`

    self.cache[content_id] = {...}`}</code>
            </pre>
            <p className="mt-6 border-t border-line pt-5 text-sm leading-relaxed text-ink-3">
              Everything the four policies disagree about happens inside that one
              highlighted call. The rest of the simulator is identical for all of
              them.
            </p>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}

export function PolicySection() {
  return (
    <Section id="method" className="border-t border-line">
      <Reveal>
        <H2>Four ways to answer the same question</H2>
        <Lede>
          Two are textbook rules that have not changed in decades. Two try to
          work it out at runtime. All four see the identical request stream.
        </Lede>
      </Reveal>

      {}
      <div className="mt-14 grid gap-4 md:grid-cols-2">
        {POLICIES.map((p, i) => (
          <Reveal key={p.id} delay={i * 0.07}>
            <article
              className="flex h-full flex-col rounded-tile border border-line p-7 sm:p-9"
              style={{
                background:
                  i > 1
                    ? `linear-gradient(160deg, color-mix(in oklab, var(${p.colorVar}) 11%, var(--raised)), var(--raised) 62%)`
                    : "var(--raised)",
              }}
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="size-2.5 rounded-full"
                  style={{ background: `var(${p.colorVar})` }}
                />
                <h3 className="text-xl font-semibold tracking-tight text-ink">
                  {p.name}
                </h3>
                <span className="ml-auto font-mono text-[0.68rem] uppercase tracking-[0.14em] text-ink-3">
                  {i > 1 ? "learned" : "fixed rule"}
                </span>
              </div>

              <p className="mt-4 text-[0.95rem] text-ink-3">{p.full}</p>

              <code
                className="mt-5 block overflow-x-auto rounded-xl border border-line bg-bg px-4 py-3 font-mono text-[0.8rem] whitespace-nowrap"
                style={{ color: `var(${p.colorVar})` }}
              >
                {p.rule}
              </code>

              <p className="mt-6 leading-relaxed text-ink-2">{p.idea}</p>

              <div className="mt-6 border-t border-line pt-5">
                <p className="flex gap-2.5 text-sm leading-relaxed text-ink-3">
                  <WarningDiamondIcon
                    size={17}
                    className="mt-0.5 shrink-0"
                    aria-hidden
                  />
                  <span>
                    <span className="sr-only">Weakness. </span>
                    {p.breaks}
                  </span>
                </p>
                <p className="mt-4 font-mono text-[0.7rem] text-ink-3">
                  {p.file}
                </p>
              </div>
            </article>
          </Reveal>
        ))}
      </div>

      <Reveal delay={0.1} className="mt-4">
        <div className="rounded-tile border border-line bg-raised p-7 sm:p-9">
          <h3 className="text-lg font-semibold tracking-tight text-ink">
            What AS-RL is actually choosing between
          </h3>
          <p className="mt-3 max-w-[68ch] text-sm leading-relaxed text-ink-2">
            The Q-table is deliberately tiny: a hit-rate bucket crossed with a
            trend gives 15 states, and there are three actions. That is small
            enough to print, which is the point. You can look at the table and
            say why it did what it did.
          </p>
          <div className="mt-7 grid gap-3 sm:grid-cols-3">
            {AS_RL_ACTIONS.map((a) => (
              <div key={a.name} className="rounded-xl border border-line bg-bg p-5">
                <p className="font-mono text-sm text-ink">{a.name}</p>
                <div className="mt-4 flex gap-1.5">
                  <div
                    className="h-2 rounded-full bg-s-asrl"
                    style={{ width: `${a.recency * 100}%` }}
                  />
                  <div
                    className="h-2 flex-1 rounded-full"
                    style={{ background: "var(--line-strong)" }}
                  />
                </div>
                <p className="tnum mt-3 text-xs text-ink-3">
                  recency {a.recency.toFixed(2)}, frequency{" "}
                  {a.frequency.toFixed(2)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-8 border-t border-line pt-7">
            <h4 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink-3">
              Where Adaptive-RL ended up
            </h4>
            <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10">
              <div className="flex shrink-0 items-baseline gap-5">
                <div>
                  <p className="tnum text-3xl font-semibold text-ink">
                    {FINAL_STATE.adaptiveRl.recencyWeight.toFixed(2)}
                  </p>
                  <p className="mt-1 text-xs text-ink-3">recency</p>
                </div>
                <div>
                  <p className="tnum text-3xl font-semibold text-ink-2">
                    {FINAL_STATE.adaptiveRl.frequencyWeight.toFixed(2)}
                  </p>
                  <p className="mt-1 text-xs text-ink-3">frequency</p>
                </div>
              </div>
              <p className="max-w-[58ch] text-sm leading-relaxed text-ink-2">
                It starts at 0.55 and 0.45 and finishes hard against its upper
                bound of{" "}
                {FINAL_STATE.adaptiveRl.weightUpperBound.toFixed(2)}, with a
                shift flagged. In other words the agent wanted to lean even
                further on recency and the clamp stopped it. On this workload the
                learned answer is close to &ldquo;be LRU, but discount the
                one-time spikes&rdquo;, which is a smaller and less interesting
                result than &ldquo;it learned to balance&rdquo;.
              </p>
            </div>
          </div>
        </div>
      </Reveal>
    </Section>
  );
}

export function ExperimentSection() {
  return (
    <Section id="experiment" className="border-t border-line bg-sunken">
      <Reveal>
        <H2>The traffic is built to have a trap in it</H2>
        <Lede>
          Real request streams are not uniform. This generator mixes five
          patterns, and one of them exists purely to punish a policy that only
          counts frequency.
        </Lede>
      </Reveal>

      <Reveal delay={0.12} className="mt-14">
        <WorkloadBar />
      </Reveal>

      <Reveal delay={0.16} className="mt-14">
        <div className="grid gap-x-10 gap-y-8 border-t border-line pt-10 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              k: "Cache capacity",
              v: CONFIG.cacheCapacity,
              d: `${((CONFIG.cacheCapacity / CONFIG.numContents) * 100).toFixed(2)}% of the catalogue`,
            },
            {
              k: "Periodic cycles",
              v: WORKLOAD_DETAIL.periodicCycleCount,
              d: `intervals from ${WORKLOAD_DETAIL.periodicIntervalMin.toLocaleString("en-US")} to ${WORKLOAD_DETAIL.periodicIntervalMax.toLocaleString("en-US")} requests`,
            },
            {
              k: "Viral items",
              v: WORKLOAD_DETAIL.viralUniqueItems,
              d: `${WORKLOAD_DETAIL.viralMaxRequestsPerItem} requests each, then never again`,
            },
            {
              k: "Seeds",
              v: CONFIG.seeds.join(" and "),
              d: "same seed reproduces the same request list exactly",
            },
          ].map((s) => (
            <div key={s.k}>
              <dt className="text-xs uppercase tracking-[0.1em] text-ink-3">
                {s.k}
              </dt>
              <dd className="tnum mt-2 text-3xl font-semibold tracking-tight text-ink">
                {s.v}
              </dd>
              <dd className="mt-2 text-sm leading-relaxed text-ink-3">{s.d}</dd>
            </div>
          ))}
        </div>
      </Reveal>
    </Section>
  );
}

export function ResultsSection() {
  return (
    <Section id="results" className="border-t border-line">
      <Reveal>
        <p className="font-mono text-[0.7rem] uppercase tracking-[0.22em] text-accent-ink">
          Measured, not estimated
        </p>
        <H2>
          <span className="mt-5 block">
            Everything lands between LRU and the ceiling
          </span>
        </H2>
        <Lede>
          Cumulative hit rate, sampled every{" "}
          {CONFIG.windowSize.toLocaleString("en-US")} requests on seed{" "}
          {CONFIG.seeds[0]}, against Belady&rsquo;s optimal offline policy. Only
          about 57 percent is reachable at all, because roughly 40 percent of
          this workload is random traffic over 9,550 items and a 125-item cache
          cannot hold it.
        </Lede>
        <Lede>
          The dashed line is the control: the same scoring function with fixed
          weights and no learning. It finishes within 0.35 points of both
          learned policies, which is the uncomfortable part of this result.
        </Lede>
      </Reveal>

      <Reveal delay={0.12} className="mt-12">
        <HitRateChart />
      </Reveal>

      <Reveal delay={0.1} className="mt-16">
        <div className="rounded-tile border border-line-strong bg-raised p-7 sm:p-10">
          <h3 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            The recency term had underflowed to zero
          </h3>
          <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="max-w-[58ch] text-[0.95rem] leading-relaxed text-ink-2">
                The score is{" "}
                <code className="rounded bg-bg px-1.5 py-0.5 font-mono text-[0.85em] text-ink">
                  wR &middot; exp(-recency / 20) + wF &middot; log1p(frequency)
                </code>
                . Instrumenting it at eviction time showed the median recency of
                a cached item is{" "}
                <span className="tnum font-semibold text-ink">
                  {findings.scoreAudit.median_recency_of_cached_item}
                </span>
                , so that first term evaluates to about 1e-11. It is zero for{" "}
                <span className="tnum font-semibold text-ink">
                  {findings.scoreAudit.recency_term[
                    "pct_effectively_zero_below_1e-6"
                  ].toFixed(0)}
                  %
                </span>{" "}
                of cached items. The weight the agents spend their whole run
                tuning was multiplying nothing.
              </p>
              <div className="mt-8">
                <ScoreTermBars />
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-ink">
                Changing only the decay constant, with no learning at all
              </p>
              <div className="mt-6">
                <DecaySweep />
              </div>
              <p className="mt-7 max-w-[52ch] border-t border-line pt-6 text-[0.95rem] leading-relaxed text-ink-2">
                Setting it to 1000 is worth{" "}
                <span className="font-semibold text-ink">11.8 points</span>. The
                curve turns over again at 5000, where the term goes flat and
                stops carrying information, so this is a real optimum rather
                than a monotonic artefact. Correcting the scale is what moved
                AS-RL from 36.05 to 44.26 percent.
              </p>
            </div>
          </div>
        </div>
      </Reveal>

      <div className="mt-20 grid gap-14 lg:grid-cols-2 lg:gap-20">
        <Reveal>
          <h3 className="text-xl font-semibold tracking-tight text-ink">
            Where the time actually goes
          </h3>
          <p className="mt-3 max-w-[52ch] text-[0.95rem] leading-relaxed text-ink-2">
            Average latency is a direct function of hit rate here, so this is the
            same result in the units a user would feel. Note how close every
            policy sits to the miss cost. Winning by seven points still leaves
            you nearer 200 ms than 10 ms.
          </p>
          <div className="mt-10">
            <LatencyScale />
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <h3 className="text-xl font-semibold tracking-tight text-ink">
            Every number, per seed
          </h3>
          <p className="mt-3 max-w-[52ch] text-[0.95rem] leading-relaxed text-ink-2">
            Two runs. Adaptive-RL wins both, but the size of the win moves by
            more than two points between them, which matters for the next
            section.
          </p>
          <div className="mt-8">
            <SeedTable />
          </div>
        </Reveal>
      </div>

      {}
      <Reveal delay={0.1} className="mt-16">
        <div className="rounded-tile border border-line-strong bg-raised p-7 sm:p-10">
          <h3 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
            The interval on that gap contains zero
          </h3>
          <div className="mt-7 grid gap-8 sm:grid-cols-[auto_1fr] sm:gap-12">
            <dl className="grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-1">
              {[
                {
                  k: "Mean gap over LFU",
                  v: `+${(RL_VS_LFU_GAP.meanGap * 100).toFixed(2)} pp`,
                },
                {
                  k: "Standard deviation",
                  v: `${(RL_VS_LFU_GAP.stdGap * 100).toFixed(2)} pp`,
                },
                { k: "Sample size", v: `n = ${RL_VS_LFU_GAP.n}` },
                {
                  k: "95% interval",
                  v: `${(RL_VS_LFU_GAP.ci95Low * 100).toFixed(1)} to ${(RL_VS_LFU_GAP.ci95High * 100).toFixed(1)} pp`,
                },
              ].map((s) => (
                <div key={s.k}>
                  <dt className="text-xs text-ink-3">{s.k}</dt>
                  <dd className="tnum mt-1 text-lg font-semibold text-ink">
                    {s.v}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="max-w-[58ch] text-[0.95rem] leading-relaxed text-ink-2">
              With two samples, the 95 percent confidence interval on the gap
              runs from below zero to above 27 points. The measured effect is
              large and it appeared in both runs, and that is still not the same
              as having shown it. I am reporting the interval rather than
              quietly dropping it, because dropping it is how a 7.7 point gain
              turns into a claim it cannot support.
            </p>
          </div>
        </div>
      </Reveal>
    </Section>
  );
}

export function SizeSection() {
  const s42 = sizeAware["42"];
  const stats = s42.size_stats;
  const p = s42.policies;
  const best = (metric) =>
    Object.entries(p).sort((a, b) => b[1][metric] - a[1][metric])[0];
  const [bestObjName, bestObj] = best("object_hit_rate");
  const [bestByteName, bestByte] = best("byte_hit_rate");

  return (
    <Section id="sizes" className="border-t border-line">
      <Reveal>
        <H2>Then I made the objects different sizes</H2>
        <Lede>
          Everything above treats the cache as {CONFIG.cacheCapacity} identical
          slots. Real caches hold bytes, and real objects are wildly uneven: here
          the median is {(stats.median_bytes / 1024).toFixed(1)} KB, but the
          largest one percent of objects take up{" "}
          {(stats.top1pct_share_of_bytes * 100).toFixed(0)} percent of all the
          space. The cache is now {(s42.capacity_bytes / 1e6).toFixed(2)} MB
          rather than a number of slots.
        </Lede>
        <Lede>
          That splits the score in two. Object hit rate is how often a request is
          served fast. Byte hit rate is how much data you avoided fetching, which
          is the number an origin bill is written against. They disagree, and no
          policy here wins both.
        </Lede>
      </Reveal>

      <Reveal delay={0.12} className="mt-14">
        <SizeTradeoff />
      </Reveal>

      <Reveal delay={0.14} className="mt-14">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="contents">
            <div className="rounded-tile border border-line bg-raised p-7 sm:p-9">
              <h3 className="text-lg font-semibold tracking-tight text-ink">
                The ranking inverted
              </h3>
              <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-2">
                LFU was the worst policy when every object was one slot, at 31.4
                percent. With real sizes it is the best size-blind policy at{" "}
                <span className="tnum font-semibold text-ink">
                  {(p["LFU"].object_hit_rate * 100).toFixed(1)}%
                </span>
                , and LRU fell to last. A byte-limited cache punishes the random
                long tail on its own, because those objects tend to be large, so
                the cache fills with small popular ones. That is what LFU pins
                and what LRU keeps throwing away.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-ink-3">
                The byte simulator reproduces the slot results exactly when every
                object is given the same size, so this is caused by size, not by
                a change of simulator.
              </p>
            </div>

            <div className="rounded-tile border border-line bg-raised p-7 sm:p-9">
              <h3 className="text-lg font-semibold tracking-tight text-ink">
                Same bytes, ten times the objects
              </h3>
              <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5">
                <div>
                  <dt className="text-xs text-ink-3">Size blind, resident</dt>
                  <dd className="tnum mt-1 text-2xl font-semibold text-ink">
                    {p["Score-only (size blind)"].objects_resident.toLocaleString("en-US")}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-ink-3">Size aware, resident</dt>
                  <dd className="tnum mt-1 text-2xl font-semibold text-ink">
                    {p["Score-only/size^0.5"].objects_resident.toLocaleString("en-US")}
                  </dd>
                </div>
              </dl>
              <p className="mt-5 text-[0.95rem] leading-relaxed text-ink-2">
                Dividing the score by size makes the policy prefer cheap objects,
                so the same {(s42.capacity_bytes / 1e6).toFixed(2)} MB holds far
                more of them. Object hit rate climbs to{" "}
                <span className="tnum font-semibold text-ink">
                  {(bestObj.object_hit_rate * 100).toFixed(1)}%
                </span>{" "}
                and byte hit rate falls to{" "}
                <span className="tnum font-semibold text-ink">
                  {(bestObj.byte_hit_rate * 100).toFixed(1)}%
                </span>
                . You are choosing which number to be good at.
              </p>
            </div>
          </div>
        </div>
      </Reveal>

      <Reveal delay={0.1} className="mt-12">
        <div className="rounded-tile border border-line-strong bg-raised p-7 sm:p-9">
          <h3 className="text-lg font-semibold tracking-tight text-ink">
            Why this is the version worth building on
          </h3>
          <p className="mt-3 max-w-[75ch] text-[0.95rem] leading-relaxed text-ink-2">
            The diagnosis above found the learning had nothing to act on: the
            three AS-RL modes scored within 0.44 points of each other, so there
            was no decision worth making. Size changes that. The best setting
            genuinely depends on what you are optimising and on the traffic, and
            no fixed exponent is right everywhere. That is a real decision, and
            it is the first thing in this project a learned policy would have a
            defensible reason to make.
          </p>
          <p className="mt-4 max-w-[75ch] text-sm leading-relaxed text-ink-3">
            The dashed reference is an approximation. Optimal caching with
            variable object sizes is NP-hard, and the size-aware policy beats the
            approximation on object hit rate, which is the proof that it is not a
            true ceiling. Sizes here are still synthetic; using the size column
            from a real trace is the next step.
          </p>
        </div>
      </Reveal>
    </Section>
  );
}

export function LimitsSection() {
  return (
    <Section id="limits" className="border-t border-line bg-sunken">
      <div className="grid gap-14 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-24">
        <Reveal>
          <H2>What I would not claim from this</H2>
          <Lede>
            Written before anyone else could point them out. Each of these is a
            reason the headline number is softer than it looks.
          </Lede>
        </Reveal>

        <Reveal delay={0.1}>
          <ol className="flex flex-col">
            {LIMITATIONS.map((l, i) => (
              <li
                key={l.title}
                className="border-t border-line py-7 first:border-t-0 first:pt-0"
              >
                <div className="flex gap-5">
                  <span className="tnum mt-0.5 shrink-0 font-mono text-sm text-ink-3">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold tracking-tight text-ink">
                      {l.title}
                    </h3>
                    <p className="mt-2.5 max-w-[62ch] leading-relaxed text-ink-2">
                      {l.body}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-10 rounded-tile border border-line bg-raised p-7">
            <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-ink-3">
              Next
            </h3>
            <ul className="mt-5 flex flex-col gap-3">
              {FUTURE.map((f) => (
                <li key={f} className="flex gap-3 text-[0.95rem] text-ink-2">
                  <span aria-hidden className="mt-2 size-1 shrink-0 rounded-full bg-accent" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </Section>
  );
}

export function UsesSection() {
  return (
    <Section id="uses" className="border-t border-line">
      <Reveal>
        <p className="font-mono text-[0.7rem] uppercase tracking-[0.22em] text-accent-ink">
          Where this problem is real
        </p>
        <H2>
          <span className="mt-5 block">
            Four places that make this exact decision
          </span>
        </H2>
        <Lede>
          The simulator is a toy. The problem is not. In each of these the cache
          is small, the catalogue is huge, and a miss costs real time.
        </Lede>
      </Reveal>

      <div className="mt-14 grid gap-4 md:grid-cols-2">
        {APPLICATIONS.map((a, i) => {
          const ref = REFERENCES.find((r) => r.id === a.refId);
          return (
            <Reveal key={a.id} delay={i * 0.07}>
              <article className="flex h-full flex-col rounded-tile border border-line bg-raised p-7 sm:p-9">
                <div className="flex items-start gap-4">
                  <span
                    aria-hidden
                    className="tnum mt-1 font-mono text-sm text-accent-ink"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                    {a.title}
                  </h3>
                </div>

                <p className="mt-5 leading-relaxed text-ink-2">{a.body}</p>

                <div className="mt-auto pt-7">
                  <p className="border-l-2 border-line-strong pl-4 text-sm leading-relaxed text-ink-3">
                    {a.reality}
                  </p>
                  {ref ? (
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-accent-ink transition-opacity duration-200 hover:opacity-80"
                    >
                      {ref.authors.split(",")[0].trim()} et al., {ref.year}
                      <ArrowUpRightIcon size={14} weight="bold" aria-hidden />
                    </a>
                  ) : null}
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>
    </Section>
  );
}

export function RefsSection() {
  return (
    <Section id="refs" className="border-t border-line bg-sunken">
      <Reveal>
        <H2>What I read</H2>
        <Lede>
          Roughly in the order I found them. The note under each one is what I
          took from it, not its abstract.
        </Lede>
      </Reveal>

      <div className="mt-14 flex flex-col gap-14">
        {REF_GROUPS.map((group) => (
          <Reveal key={group}>
            <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-ink-3">
              {group}
            </h3>
            <ul className="mt-6 flex flex-col">
              {REFERENCES.filter((r) => r.group === group).map((r) => (
                <li key={r.id} className="border-t border-line py-7">
                  <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-12">
                    <div>
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="group inline-flex items-start gap-1.5 text-ink transition-colors duration-200 hover:text-accent-ink"
                      >
                        <span className="font-medium leading-snug">
                          {r.title}
                        </span>
                        <ArrowUpRightIcon
                          size={14}
                          weight="bold"
                          aria-hidden
                          className="mt-1.5 shrink-0 opacity-45 transition-opacity duration-200 group-hover:opacity-100"
                        />
                      </a>
                      <p className="mt-2 text-sm text-ink-3">
                        {r.authors}
                        <br />
                        {r.venue}, {r.year}
                      </p>
                    </div>
                    <p className="text-[0.95rem] leading-relaxed text-ink-2">
                      {r.takeaway}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-line py-16">
      <div className="mx-auto w-full max-w-[1400px] px-5 sm:px-8">
        <div className="flex flex-col gap-10 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-lg font-semibold tracking-tight text-ink">
              Edge Cache RL
            </p>
            <p className="mt-2 max-w-[46ch] text-sm leading-relaxed text-ink-3">
              Built by Harshavardhanan R. The simulator, the four policies and
              the experiment scripts are all in the repository, along with the
              JSON that every number on this page is read from.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-7 gap-y-3 text-sm">
            <a
              href="https://github.com/rharshavardhanan/edge-cache-rl"
              target="_blank"
              rel="noreferrer"
              className="text-ink-2 transition-colors duration-200 hover:text-ink"
            >
              Repository
            </a>
            <a
              href="#results"
              className="text-ink-2 transition-colors duration-200 hover:text-ink"
            >
              Results
            </a>
            <a
              href="#refs"
              className="text-ink-2 transition-colors duration-200 hover:text-ink"
            >
              References
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
