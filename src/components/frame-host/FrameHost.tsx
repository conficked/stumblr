"use client";

import { useEffect, useMemo, useRef } from "react";
import { Check, Clock3, ExternalLink, ThumbsUp } from "lucide-react";
import { CatalogueEntry, Topic } from "@/lib/catalogue/types";
import {
  FRAME_PERMISSIONS_POLICY,
  FRAME_SANDBOX,
  LOAD_TIMEOUT_MS,
} from "./framePolicies";
import { FramePhase } from "./useFrameCycle";
import { Button } from "@/components/ui/button";
import { Replay, useReplay } from "@/components/ui/replay";
import { StumblrMark, StumblrSymbol } from "@/components/explorer/StumblrMark";
import { TOPIC_COLORS, TOPIC_OPTIONS } from "@/components/explorer/PreferencesDrawer";

type FrameHostProps = {
  entry: CatalogueEntry | null;
  phase: FramePhase;
  token: number;
  message: string | null;
  onReady: (token: number) => void;
  onTimeout: (token: number) => void;
  onError: (token: number) => void;
  onStumbl?: () => void;
  nextDisabled?: boolean;
  topics?: Topic[];
  onToggleTopic?: (topic: Topic) => void;
  onClearTopics?: () => void;
  likedCount?: number;
  historyCount?: number;
  onOpenLiked?: () => void;
  onOpenHistory?: () => void;
};

export function FrameHost({
  entry,
  phase,
  token,
  message,
  onReady,
  onTimeout,
  onError,
  onStumbl,
  nextDisabled = false,
  topics = [],
  onToggleTopic,
  onClearTopics,
  likedCount = 0,
  historyCount = 0,
  onOpenLiked,
  onOpenHistory,
}: FrameHostProps) {
  const timeoutIdRef = useRef<number | null>(null);
  const [heroSpins, spinHero] = useReplay();
  const outcome = entry?.fixtureOutcome;

  useEffect(() => {
    if (phase !== "loading") return;
    const timeoutMs = outcome === "timeout" ? 1200 : LOAD_TIMEOUT_MS;
    timeoutIdRef.current = window.setTimeout(() => onTimeout(token), timeoutMs);
    return () => {
      if (timeoutIdRef.current) window.clearTimeout(timeoutIdRef.current);
    };
  }, [outcome, phase, token, onTimeout]);

  useEffect(() => {
    if (phase !== "loading" || !entry) return;
    if (outcome === "error") {
      const id = window.setTimeout(() => onError(token), 150);
      return () => window.clearTimeout(id);
    }
    return;
  }, [entry, outcome, phase, token, onError]);

  const domain = useMemo(() => (entry ? entry.domain : null), [entry]);

  if (!entry) {
    const triggerStumbl = () => {
      if (!onStumbl || nextDisabled) return;
      spinHero();
      onStumbl();
    };
    return (
      <section
        className="landing-grid relative flex h-full flex-1 flex-col items-center justify-center overflow-y-auto rounded-md border border-[color:var(--ui-border)] px-4 py-6 sm:px-8 sm:py-12"
        aria-live="polite"
      >
        <div className="fx-enter my-auto flex w-full max-w-2xl flex-col items-center text-center">
          <button
            type="button"
            onClick={triggerStumbl}
            disabled={!onStumbl || nextDisabled}
            aria-label="Start stumbling"
            className="group mb-3 inline-flex cursor-pointer flex-col items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-4 disabled:cursor-default sm:mb-4 sm:gap-3"
          >
            <span className="inline-flex rounded-full shadow-[0_8px_22px_-8px_rgba(230,53,11,0.5)] transition-transform duration-200 ease-out group-hover:-rotate-6 group-hover:scale-105 group-active:scale-95">
              <StumblrSymbol className="h-16 w-16 sm:h-20 sm:w-20" />
            </span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/stumblr-wordmark.svg"
              alt=""
              width={210}
              height={30}
              className="h-6 w-auto select-none sm:h-8"
            />
          </button>

          <h2 className="mt-1.5 max-w-lg text-xl font-bold tracking-tight text-[var(--text-main)] sm:mt-2 sm:text-3xl">
            The internet’s a big place. Take a wrong turn.
          </h2>
          <p className="mt-2 max-w-md text-sm text-[var(--ui-muted)] sm:mt-2.5 sm:text-base">
            One button, one weird corner of the web at a time.{" "}
            <span className="font-medium text-[var(--text-main)]">Press Stumbl to begin.</span>
          </p>

          {onStumbl ? (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3 sm:mt-6">
              <Button
                variant="primary"
                size="lg"
                onClick={triggerStumbl}
                disabled={nextDisabled}
                aria-label="Stumbl"
                className="h-12 rounded-md px-8 text-base font-semibold shadow-[0_4px_0_#9e2206,0_14px_28px_-10px_rgba(230,53,11,0.55)] hover:-translate-y-0.5 hover:shadow-[0_5px_0_#9e2206,0_18px_32px_-10px_rgba(230,53,11,0.6)] active:translate-y-[2px] active:shadow-[0_1px_0_#9e2206] sm:h-14 sm:px-9 sm:text-lg"
              >
                <span className="mr-2.5 inline-flex">
                  <Replay count={heroSpins} effect="fx-spin">
                    <StumblrMark className="h-5 w-5 sm:h-6 sm:w-6" />
                  </Replay>
                </span>
                Stumbl
              </Button>
            </div>
          ) : null}

          {onToggleTopic ? (
            <div className="mt-6 w-full max-w-xl border-t border-[color:var(--ui-border)]/70 pt-5 sm:mt-8 sm:pt-6">
              <div className="mb-2.5 flex items-center justify-center gap-2 text-[11px] font-medium uppercase tracking-wider text-[var(--ui-muted)] sm:mb-3 sm:text-xs">
                <span>
                  {topics.length === 0
                    ? "Pick interests (optional)"
                    : `Stumbling into ${topics.length} ${topics.length === 1 ? "topic" : "topics"}`}
                </span>
                {topics.length > 0 && onClearTopics ? (
                  <button
                    type="button"
                    onClick={onClearTopics}
                    className="cursor-pointer rounded px-1.5 py-0.5 text-[11px] font-semibold normal-case tracking-normal text-[var(--cta)] underline-offset-2 hover:underline"
                  >
                    Reset
                  </button>
                ) : null}
              </div>
              <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
                {TOPIC_OPTIONS.map((topic) => {
                  const selected = topics.includes(topic);
                  return (
                    <button
                      key={topic}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => onToggleTopic(topic)}
                      className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium capitalize transition-all duration-150 active:scale-[0.95] sm:min-h-9 sm:px-3.5 sm:text-sm ${
                        selected
                          ? "fx-chip border-[var(--cta)] bg-[var(--cta)] text-white shadow-[0_2px_0_#9e2206]"
                          : "border-[color:var(--ui-border)] bg-white/90 text-[var(--text-main)] shadow-[0_1px_0_rgba(0,0,0,0.05)] hover:-translate-y-0.5 hover:border-[#aeb6c2] hover:bg-white"
                      }`}
                    >
                      {selected ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: TOPIC_COLORS[topic] }}
                        />
                      )}
                      {topic}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {(likedCount > 0 && onOpenLiked) || (historyCount > 0 && onOpenHistory) ? (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {likedCount > 0 && onOpenLiked ? (
                <button
                  type="button"
                  onClick={onOpenLiked}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[color:var(--ui-border)] bg-white/80 px-3 py-1.5 text-xs font-medium text-[var(--text-main)] transition hover:bg-white active:scale-[0.97]"
                >
                  <ThumbsUp className="h-3.5 w-3.5 text-emerald-600" />
                  Liked ({likedCount})
                </button>
              ) : null}
              {historyCount > 0 && onOpenHistory ? (
                <button
                  type="button"
                  onClick={onOpenHistory}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[color:var(--ui-border)] bg-white/80 px-3 py-1.5 text-xs font-medium text-[var(--text-main)] transition hover:bg-white active:scale-[0.97]"
                >
                  <Clock3 className="h-3.5 w-3.5 text-[var(--ui-muted)]" />
                  History ({historyCount})
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <section
      className="flex min-h-0 flex-1 flex-col rounded-md border border-[color:var(--ui-border)] bg-[color:var(--surface-frame)]"
    >
      <header className="flex items-center justify-between gap-2 border-b border-[color:var(--ui-border)] px-3 py-2 text-xs text-[var(--ui-muted)]">
        <p className="min-w-0">
          Destination domain:{" "}
          <span data-testid="active-entry-domain" className="font-semibold text-[var(--text-main)]">
            {domain}
          </span>
          <span
            data-testid="active-entry-title"
            className="ml-2 hidden truncate text-[11px] text-[var(--ui-muted)] md:inline"
          >
            {entry.title}
          </span>
        </p>
        <a
          href={entry.canonicalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[var(--cta)] hover:text-[var(--cta-hover)]"
        >
          Open original <ExternalLink className="h-3 w-3" />
        </a>
      </header>

      <div className="relative flex-1 min-h-0 bg-white">
        <iframe
          key={token}
          src={outcome === "error" ? "http://127.0.0.1:9/unreachable" : entry.canonicalUrl}
          title={`Destination: ${entry.title}`}
          className={`w-full ${phase === "loading" ? "opacity-0" : phase === "ready" ? "fx-fade-in" : ""}`}
          style={{
            position: "absolute",
            inset: "0",
            width: "100%",
            height: "100%",
            display: "block",
          }}
          sandbox={FRAME_SANDBOX}
          allow={FRAME_PERMISSIONS_POLICY}
          loading="eager"
          referrerPolicy="strict-origin-when-cross-origin"
          onLoad={() => {
            if (outcome === "timeout" || outcome === "error") return;
            onReady(token);
          }}
          onError={() => onError(token)}
        />
        {phase !== "ready" ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/55 px-6">
            <div className="max-w-md text-center">
              <p className="text-base font-semibold text-white">
                {phase === "loading" ? "Loading destination…" : "Destination needs attention"}
              </p>
              <p className="mt-2 text-sm text-zinc-200">
                {message ??
                  "Framed sites can block embeds or navigate internally. Use Open original if this state persists."}
              </p>
            </div>
          </div>
        ) : null}
      </div>

      <footer className="border-t border-[color:var(--ui-border)] px-3 py-2 text-xs text-[var(--ui-muted)]">
        Internal cross-origin navigation and deep URL capture cannot be guaranteed from inside iframes.
      </footer>
    </section>
  );
}

export function ExhaustedState({ onReset }: { onReset: () => void }) {
  return (
    <section className="flex h-full items-center justify-center rounded-md border border-[color:var(--ui-border)] bg-[color:var(--surface)] px-6 text-center">
      <div className="max-w-lg">
        <h2 className="text-xl font-semibold text-[var(--text-main)]">Try another direction</h2>
        <p className="mt-2 text-sm text-[var(--ui-muted)]">
          No destinations match these interests yet. Try All topics or choose another interest.
        </p>
        <Button variant="primary" size="lg" className="mt-4 pointer-events-auto" onClick={onReset}>
          Choose interests
        </Button>
      </div>
    </section>
  );
}
