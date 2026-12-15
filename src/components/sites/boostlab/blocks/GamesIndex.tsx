"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import type { Game } from "@/types/boostlab";
import { slugify } from "@/lib/utils";
import { Container } from "../ui/Layout";
import { Button } from "../ui/Button";
import { gamesPage } from "../content";
import styles from "./GamesIndex.module.css";

const { games } = gamesPage;

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** `2026-10-31` → `31 October 2026`. Built by hand so server and browser always agree. */
function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

const yearOf = (game: Game) => (game.released ? game.released.slice(0, 4) : "TBA");
/** A game with a store page is out; one without is still coming. */
const isOut = (game: Game) => Boolean(game.url);
const numberOf = (i: number) => String(i + 1).padStart(2, "0");
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Scrolls a game's row to the top of the screen, under the fixed header. */
const scrollToGame = (i: number) =>
  document
    .getElementById(slugify(games[i].title))
    ?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" });

/**
 * The games as an index under the page's heading (GamesHero), in the order content.ts
 * lists them: each game is a row with its number, name, genre, year and status. With a mouse, the row under the pointer fills with the game's colour and a
 * short silent loop of it follows the pointer (games without a loop show their stills in
 * turn). Clicking or tapping a row opens it in place: the trailer and stills on one side,
 * the blurb, facts and store link on the other. One row is open at a time: opening another
 * closes it, and the page keeps the row just clicked where it was on screen.
 */
export function GamesIndex() {
  const id = useId();
  const [open, setOpen] = useState<number | null>(null);
  // Panels are only built the first time they open, so nothing in them loads before then.
  const [built, setBuilt] = useState<number[]>([]);
  // The row under the mouse, and where the pointer came in, so the preview can start
  // beside it even if the pointer hasn't moved since (a row scrolled in under it).
  const [hovered, setHovered] = useState<{ index: number; x: number; y: number } | null>(null);
  // Only one clip plays at a time across all the panels.
  const playing = useRef<HTMLVideoElement | null>(null);

  /*
   * When the open row is above the one being opened, it closes at once rather than folding
   * up, and the page scrolls by the height it gave back: otherwise the row just clicked
   * would slide up from under the pointer.
   */
  const [instant, setInstant] = useState<number | null>(null);
  // What to do once the new row is open: keep it where it was, or bring it into view.
  const after = useRef<{ index: number; keepTop?: number } | null>(null);

  const show = (i: number | null, reveal = false) => {
    setHovered(null);
    if (i === null) {
      setInstant(null);
      setOpen(null);
      return;
    }
    if (i === open) {
      if (reveal) scrollToGame(i);
      return;
    }
    const row = document.getElementById(`${id}-row-${i}`);
    after.current = { index: i, keepTop: reveal ? undefined : row?.getBoundingClientRect().top };
    setInstant(open !== null && open < i ? open : null);
    setBuilt((current) => (current.includes(i) ? current : [...current, i]));
    setOpen(i);
  };

  const toggle = (i: number) => show(open === i ? null : i);

  useLayoutEffect(() => {
    const next = after.current;
    after.current = null;
    if (!next) return;
    if (next.keepTop === undefined) {
      scrollToGame(next.index);
      return;
    }
    const row = document.getElementById(`${id}-row-${next.index}`);
    const shift = row ? row.getBoundingClientRect().top - next.keepTop : 0;
    if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: "instant" });
  }, [open, id]);

  // The hash listener below is set up once, so it reaches the current `show` through this.
  const showLatest = useRef(show);
  useEffect(() => {
    showLatest.current = show;
  });

  /*
   * The page's address can name a game (#pyramid-diggers), from a link elsewhere: its
   * row opens and comes into view.
   */
  useEffect(() => {
    const openFromHash = () => {
      const slug = decodeURIComponent(window.location.hash.slice(1));
      const i = games.findIndex((game) => slugify(game.title) === slug);
      if (i >= 0) showLatest.current(i, true);
    };
    // Waits a frame on load, so the page has its final layout before it scrolls.
    const frame = requestAnimationFrame(openFromHash);
    window.addEventListener("hashchange", openFromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", openFromHash);
    };
  }, []);

  const onPlay = useCallback((video: HTMLVideoElement) => {
    if (playing.current && playing.current !== video) playing.current.pause();
    playing.current = video;
  }, []);

  return (
    <section className={styles.main} aria-label="Game list">
      <Container>
        <div className={styles.head} aria-hidden="true">
          <span>No.</span>
          <span>Game</span>
          <span>Genre</span>
          <span>Year</span>
          <span>Status</span>
        </div>

        <ul className={styles.list}>
          {games.map((game, i) => {
            const isOpen = open === i;
            const rowId = `${id}-row-${i}`;
            const panelId = `${id}-panel-${i}`;
            return (
              <li
                key={game.title}
                id={slugify(game.title)}
                className={styles.item}
                data-open={isOpen}
                data-instant={instant === i}
                style={{ "--accent": game.accent } as React.CSSProperties}
              >
                <h2 className={styles.rowHeading}>
                  <button
                    type="button"
                    id={rowId}
                    className={styles.row}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggle(i)}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse" && !isOpen)
                        setHovered({ index: i, x: event.clientX, y: event.clientY });
                    }}
                    onPointerLeave={() =>
                      setHovered((current) => (current?.index === i ? null : current))
                    }
                  >
                    <span className={styles.number}>{numberOf(i)}</span>
                    <span className={styles.name}>{game.title}</span>
                    <span className={styles.meta}>
                      <span className={styles.genre}>{game.tags.join(" · ")}</span>
                      <span className={styles.year}>{yearOf(game)}</span>
                      <span className={styles.status}>{isOut(game) ? "Out now" : "Coming soon"}</span>
                    </span>
                    <span className={styles.toggle} aria-hidden="true" />
                  </button>
                </h2>

                <div
                  id={panelId}
                  className={styles.panel}
                  role="region"
                  aria-labelledby={rowId}
                  inert={!isOpen}
                >
                  <div className={styles.panelClip}>
                    {built.includes(i) ? (
                      <div className={styles.panelBody}>
                        <GamePlayer game={game} active={isOpen} onPlay={onPlay} />
                        <GameDetails game={game} />
                      </div>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </Container>

      <Peek active={hovered?.index ?? null} origin={hovered} />
    </section>
  );
}

type PlayerItem = { kind: "video"; src: string; poster: string } | { kind: "image"; src: string };

/**
 * The open panel's viewer: a 16:9 stage with the trailer (when the game has one) or a
 * still, and a row of thumbnails to switch between them. The trailer never starts on its
 * own; picking its thumbnail plays it, with sound, as the visitor asked for it.
 */
function GamePlayer({
  game,
  active,
  onPlay,
}: {
  game: Game;
  /** False once the panel closes: the trailer stops. */
  active: boolean;
  onPlay: (video: HTMLVideoElement) => void;
}) {
  const shots = game.shots?.length ? game.shots : [game.poster.url];
  // The first still doubles as the trailer's cover, so it isn't offered twice.
  const stills = game.video && shots.length > 1 ? shots.slice(1) : shots;
  const items: PlayerItem[] = [
    ...(game.video ? [{ kind: "video" as const, src: game.video, poster: shots[0] }] : []),
    ...stills.map((src) => ({ kind: "image" as const, src })),
  ];
  const [current, setCurrent] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const playNext = useRef(false);

  useEffect(() => {
    if (!active) video.current?.pause();
  }, [active]);

  // A trailer picked from its thumbnail starts once it is on the stage.
  useEffect(() => {
    if (!playNext.current) return;
    playNext.current = false;
    video.current?.play().catch(() => {});
  }, [current]);

  const pick = (k: number) => {
    if (items[k].kind !== "video") {
      setCurrent(k);
      return;
    }
    if (k === current) {
      video.current?.play().catch(() => {});
      return;
    }
    playNext.current = true;
    setCurrent(k);
  };

  const item = items[current];

  return (
    <div className={styles.player}>
      <div className={styles.stage}>
        {item.kind === "video" ? (
          <video
            key={item.src}
            ref={video}
            src={item.src}
            poster={item.poster}
            controls
            playsInline
            preload="metadata"
            aria-label={`${game.title} trailer`}
            onPlay={(event) => onPlay(event.currentTarget)}
          />
        ) : (
          <Image
            key={item.src}
            src={item.src}
            alt={`${game.title} screenshot`}
            fill
            sizes="(min-width: 64rem) 60vw, 100vw"
          />
        )}
      </div>

      {items.length > 1 ? (
        <div className={styles.thumbs} style={{ "--count": items.length } as React.CSSProperties}>
          {items.map((entry, k) => {
            // The trailer, when there is one, comes first: stills count on from it.
            const stillNumber = game.video ? k : k + 1;
            const label =
              entry.kind === "video"
                ? `Play the ${game.title} trailer`
                : `Show screenshot ${stillNumber} of ${stills.length}`;
            return (
              <button
                key={`${entry.kind}-${entry.src}`}
                type="button"
                className={styles.thumb}
                aria-label={label}
                aria-pressed={k === current}
                onClick={() => pick(k)}
              >
                <Image
                  src={entry.kind === "video" ? entry.poster : entry.src}
                  alt=""
                  fill
                  sizes="(min-width: 64rem) 12vw, 25vw"
                />
                {entry.kind === "video" ? (
                  <span className={styles.thumbTag} aria-hidden="true">
                    <span className={styles.playIcon} />
                    <span className={styles.thumbWord}>Trailer</span>
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function GameDetails({ game }: { game: Game }) {
  return (
    <div className={styles.details}>
      {game.logo ? (
        <Image
          className={styles.logo}
          src={game.logo.url}
          alt={game.title}
          width={game.logo.width}
          height={game.logo.height}
          sizes="(min-width: 64rem) 300px, 60vw"
        />
      ) : null}
      <p className={styles.tagline}>{game.tagline}</p>
      <p className={styles.blurb}>{game.blurb}</p>
      <dl className={styles.facts}>
        <div>
          <dt>Genre</dt>
          <dd>{game.tags.join(" · ")}</dd>
        </div>
        <div>
          <dt>Release</dt>
          <dd>{game.released ? formatDate(game.released) : "Coming soon"}</dd>
        </div>
        {game.url ? (
          <div>
            <dt>Store</dt>
            <dd>Steam</dd>
          </div>
        ) : null}
      </dl>
      {game.url ? (
        <div className={styles.cta}>
          <Button href={game.url} newTab withIcon>
            Play on Steam
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/** How long each still stays up in a preview without a clip. */
const SLIDE_MS = 1100;
/** Share of the remaining distance the preview covers each frame as it follows the pointer. */
const FOLLOW = 0.18;
/** Gap between the pointer and the preview, and the preview's minimum margin to the screen edge, in px. */
const GAP = 24;
const EDGE = 16;

/**
 * The preview that follows the mouse over the list. Only on devices with a precise
 * pointer that can hover; touch screens never build it. Nothing in it downloads until a
 * game's row is first hovered.
 */
function Peek({
  active,
  origin,
}: {
  active: number | null;
  /** Where the pointer was when it came onto the row. */
  origin: { x: number; y: number } | null;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Set by the follow effect: moves the preview beside a pointer position.
  const place = useRef<((x: number, y: number, snap: boolean) => void) | null>(null);
  const activeRef = useRef(active);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const [enabled, setEnabled] = useState(false);
  const [loaded, setLoaded] = useState<number[]>([]);
  // The game last shown, so the preview fades out still showing it rather than going blank.
  const [shown, setShown] = useState<number | null>(null);
  const [slide, setSlide] = useState(0);

  if (enabled && active !== null && !loaded.includes(active)) setLoaded([...loaded, active]);
  if (active !== null && active !== shown) {
    setShown(active);
    setSlide(0);
  }

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const query = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setEnabled(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Follows the pointer, easing after it. While hidden it jumps straight to the pointer,
  // so it never comes in sliding over from where it last was.
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;
    const still = reducedMotion();
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let frame = 0;
    const paint = () => {
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    };
    const tick = () => {
      x += (tx - x) * FOLLOW;
      y += (ty - y) * FOLLOW;
      if (Math.abs(tx - x) < 0.5 && Math.abs(ty - y) < 0.5) {
        x = tx;
        y = ty;
        frame = 0;
      } else {
        frame = requestAnimationFrame(tick);
      }
      paint();
    };
    place.current = (px, py, snap) => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      // Right of the pointer, or left of it when there is no room on the right.
      tx = px + GAP;
      if (tx + w > window.innerWidth - EDGE) tx = px - GAP - w;
      tx = Math.max(EDGE, tx);
      ty = Math.min(Math.max(EDGE, py - h * 0.6), window.innerHeight - h - EDGE);
      if (snap || still) {
        cancelAnimationFrame(frame);
        frame = 0;
        x = tx;
        y = ty;
        paint();
      } else if (!frame) {
        frame = requestAnimationFrame(tick);
      }
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      place.current?.(event.clientX, event.clientY, activeRef.current === null);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
      place.current = null;
    };
  }, [enabled]);

  // Coming onto a row from nowhere (the preview was hidden), it appears right beside the
  // pointer; moving from one row to the next, it keeps easing after it.
  const wasActive = useRef(false);
  useEffect(() => {
    if (origin) place.current?.(origin.x, origin.y, !wasActive.current);
    wasActive.current = origin !== null;
  }, [origin]);

  // Only the hovered game's clip plays.
  useEffect(() => {
    videos.current.forEach((video, i) => {
      if (!video) return;
      if (i === active && !reducedMotion()) video.play().catch(() => {});
      else video.pause();
    });
  }, [active, loaded]);

  // A game without a clip shows its stills in turn.
  useEffect(() => {
    if (active === null || games[active].preview || reducedMotion()) return;
    const count = games[active].shots?.length ?? 0;
    if (count < 2) return;
    const timer = window.setInterval(() => setSlide((k) => (k + 1) % count), SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [active]);

  if (!enabled) return null;

  return (
    <div ref={ref} className={styles.peek} data-visible={active !== null} aria-hidden="true">
      {loaded.map((i) => {
        const game = games[i];
        const stills = game.shots?.length ? game.shots : [game.poster.url];
        return (
          <div key={game.title} className={styles.peekLayer} data-on={i === shown}>
            {game.preview ? (
              <>
                <Image src={stills[0]} alt="" fill sizes="380px" />
                <video
                  ref={(node) => {
                    videos.current[i] = node;
                  }}
                  src={game.preview}
                  muted
                  loop
                  playsInline
                  preload="auto"
                  onPlaying={(event) => {
                    event.currentTarget.dataset.ready = "true";
                  }}
                />
              </>
            ) : (
              stills.map((src, k) => (
                <Image
                  key={src}
                  className={styles.peekSlide}
                  data-on={k === (i === shown ? slide : 0)}
                  src={src}
                  alt=""
                  fill
                  sizes="380px"
                />
              ))
            )}
          </div>
        );
      })}
    </div>
  );
}
