export type SiteLink = {
  label: string;
  url: string;
  newTab?: boolean | null;
};

export type SiteMedia = {
  mime: string;
  alt: string | null;
  url: string;
  width?: number | null;
  height?: number | null;
};

export type NewsItem = {
  /** ISO date; omitted for announcements that don't have a date yet. */
  date?: string;
  title: string;
  description: string;
  /** Optional link; items without one are shown but not clickable. */
  url?: string;
};

/** A game on the games page: its row in the list and the panel the row opens. */
export type Game = {
  title: string;
  /** The game's colour: fills its row on hover and tints its name while open. */
  accent: string;
  /** Key art. Stands in for stills a game doesn't have, and is its image in structured data. */
  poster: SiteMedia;
  /**
   * Optional trailer, played in the game's panel. Export at 1920 × 1080 (or 1280 × 720),
   * H.264 MP4, ideally under 16 MB.
   */
  video?: string;

  /** One punchy line under the game's name. */
  tagline: string;
  /** Two sentences about the game. */
  blurb: string;
  /** Short labels: genre, hook. */
  tags: string[];
  /** Store page. A game with one counts as out now; without one, as coming soon. */
  url?: string;
  /** ISO release date (`2026-10-31`). Without one the list reads "TBA". */
  released?: string;
  /**
   * A short silent loop that plays beside the pointer while it is over the game's row.
   * Cut it from the trailer: 4–8 seconds, about 960 px wide, no audio, under 500 KB.
   * Without one the game's stills take turns instead.
   */
  preview?: string;
  /** Transparent wordmark shown in the game's panel; without one the name is set in type. */
  logo?: { url: string; width: number; height: number };
  /** 16:9 stills (two or three) from the game. Without them the panel shows the poster. */
  shots?: string[];
};

export type ContactField = "name" | "email" | "subject" | "message";

export type ContactFormState = {
  status: "idle" | "success" | "error";
  /** What the visitor typed, handed back so a failed send doesn't wipe the form. */
  values: Record<ContactField, string>;
  errors?: Partial<Record<ContactField, string>>;
};

