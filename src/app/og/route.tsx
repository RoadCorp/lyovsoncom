import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { OG_PARAM_LIMITS, sanitizeOgParam } from "@/utilities/og-image";
import { oklchToHex, oklchToRgba } from "@/utilities/oklch";
import { palette } from "@/utilities/palette";
import {
  DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
  DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
} from "@/utilities/seo-metadata";
import { loadOgPicture } from "./picture";

const CACHE_CONTROL =
  "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";

/** The picture's square: the card's height within the inner hairline. */
const PICTURE_SIZE = 538;
const PICTURE_INSET = (DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT - PICTURE_SIZE) / 2;

interface OgAssets {
  crestDataUri: string;
  monoFont: ArrayBuffer;
  serifFont: ArrayBuffer;
}

// The card is the site at night: Satori needs hex/rgb, so convert the
// palette's OKLCH values rather than copying them by hand.
const { dark, light } = palette;
const OG_COLOURS = {
  background: oklchToHex(dark["--background"]),
  text: oklchToHex(light["--foam"]),
  gilt: oklchToHex(dark["--gold"]),
  blush: oklchToHex(dark["--blush"]),
  glowBurgundy: oklchToRgba(light["--burgundy"], 0.4),
  glowGilt: oklchToRgba(dark["--gold"], 0.16),
  frame: oklchToRgba(dark["--gold"], 0.32),
  frameInner: oklchToRgba(dark["--gold"], 0.14),
  rule: oklchToRgba(dark["--gold"], 0.28),
} as const;

let cachedAssetsPromise: Promise<OgAssets> | null = null;

function toArrayBuffer(buffer: Buffer): ArrayBuffer {
  const copy = new ArrayBuffer(buffer.byteLength);
  new Uint8Array(copy).set(buffer);
  return copy;
}

function loadOgAssets(): Promise<OgAssets> {
  if (!cachedAssetsPromise) {
    const root = process.cwd();
    cachedAssetsPromise = Promise.all([
      readFile(
        path.join(root, "src/app/og/fonts/newsreader-600-opsz36-latin.ttf")
      ),
      readFile(path.join(root, "src/app/og/fonts/ibm-plex-mono-500-latin.ttf")),
      readFile(path.join(root, "public/brand/lyovson-crest-mark-white.png")),
    ]).then(([serifBuffer, monoBuffer, crestBuffer]) => ({
      serifFont: toArrayBuffer(serifBuffer),
      monoFont: toArrayBuffer(monoBuffer),
      crestDataUri: `data:image/png;base64,${crestBuffer.toString("base64")}`,
    }));
  }

  return cachedAssetsPromise;
}

function getTitleFontSize(title: string, hasPicture: boolean): number {
  // Beside a picture the title has half the card's width.
  if (hasPicture) {
    if (title.length > 72) {
      return 38;
    }
    return title.length > 42 ? 46 : 56;
  }
  if (title.length > 72) {
    return 44;
  }
  if (title.length > 42) {
    return 54;
  }
  return 64;
}

function CornerFlourish({
  bottom,
  left,
  right,
  rotate,
  top,
}: {
  bottom?: number;
  left?: number;
  right?: number;
  rotate: number;
  top?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="32"
      style={{
        position: "absolute",
        ...(top === undefined ? {} : { top }),
        ...(right === undefined ? {} : { right }),
        ...(bottom === undefined ? {} : { bottom }),
        ...(left === undefined ? {} : { left }),
        transform: `rotate(${rotate}deg)`,
      }}
      viewBox="0 0 32 32"
      width="32"
    >
      <path
        d="M2 24V2H24M2 9C9 9 13 5 13 2M9 2C9 9 5 13 2 13"
        stroke={OG_COLOURS.gilt}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.65"
        strokeWidth="1.6"
      />
    </svg>
  );
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title =
    sanitizeOgParam(searchParams.get("title"), OG_PARAM_LIMITS.title) ||
    "Lyóvson.com";
  const eyebrow =
    sanitizeOgParam(searchParams.get("eyebrow"), OG_PARAM_LIMITS.eyebrow) ||
    "Writing & Archive";
  const meta =
    sanitizeOgParam(searchParams.get("meta"), OG_PARAM_LIMITS.meta) ||
    "Rafa & Jess Lyóvson";

  const imageId = searchParams.get("image");

  const [{ crestDataUri, monoFont, serifFont }, picture] = await Promise.all([
    loadOgAssets(),
    imageId ? loadOgPicture(imageId, PICTURE_SIZE) : null,
  ]);
  const titleFontSize = getTitleFontSize(title, picture !== null);
  const crestSize = picture ? 96 : 112;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        backgroundColor: OG_COLOURS.background,
        backgroundImage: `radial-gradient(circle at 22% 18%, ${OG_COLOURS.glowBurgundy}, transparent 56%), radial-gradient(circle at 84% 82%, ${OG_COLOURS.glowGilt}, transparent 52%)`,
        color: OG_COLOURS.text,
        padding: picture
          ? `56px 48px 56px ${PICTURE_INSET + PICTURE_SIZE}px`
          : "56px 68px",
        fontFamily: "Newsreader",
      }}
    >
      {/* Outer archival hairline frame */}
      <div
        style={{
          position: "absolute",
          top: 24,
          right: 24,
          bottom: 24,
          left: 24,
          border: `1px solid ${OG_COLOURS.frame}`,
          borderRadius: 16,
          display: "flex",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 34,
          right: 34,
          bottom: 34,
          left: 34,
          border: `1px solid ${OG_COLOURS.frameInner}`,
          borderRadius: 10,
          display: "flex",
        }}
      />

      <CornerFlourish right={42} rotate={90} top={42} />
      <CornerFlourish bottom={42} right={42} rotate={180} />
      {picture ? (
        <div
          style={{
            position: "absolute",
            top: PICTURE_INSET,
            left: PICTURE_INSET,
            width: PICTURE_SIZE,
            height: PICTURE_SIZE,
            display: "flex",
            overflow: "hidden",
            borderRadius: 4,
          }}
        >
          {/* biome-ignore lint/performance/noImgElement: next/og ImageResponse (Satori) requires native <img> elements */}
          <img
            alt=""
            height={PICTURE_SIZE}
            src={picture.src}
            style={{
              objectFit: "cover",
              objectPosition: picture.focus,
            }}
            width={PICTURE_SIZE}
          />
        </div>
      ) : null}
      {/* Not a fragment: Satori lays one out as a box inside the padding. */}
      {picture ? null : <CornerFlourish left={42} rotate={0} top={42} />}
      {picture ? null : <CornerFlourish bottom={42} left={42} rotate={270} />}

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "20px 24px",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
            }}
          >
            <svg
              aria-hidden="true"
              fill="none"
              height="14"
              viewBox="0 0 16 16"
              width="14"
            >
              <path
                d="M8 2L14 8L8 14L2 8Z"
                stroke={OG_COLOURS.gilt}
                strokeWidth="1.65"
              />
              <circle cx="8" cy="8" fill={OG_COLOURS.gilt} r="1.6" />
            </svg>
            <div
              style={{
                fontFamily: "IBM Plex Mono",
                fontSize: 20,
                letterSpacing: "0.22em",
                textTransform: "uppercase",
                color: OG_COLOURS.gilt,
              }}
            >
              {eyebrow}
            </div>
          </div>

          {/* biome-ignore lint/performance/noImgElement: next/og ImageResponse (Satori) requires native <img> elements */}
          <img
            alt=""
            height={crestSize}
            src={crestDataUri}
            style={{
              objectFit: "contain",
              opacity: 0.94,
            }}
            width={crestSize}
          />
        </div>

        {/* Centerpiece title */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            flex: 1,
            paddingTop: 12,
            paddingBottom: 12,
            paddingRight: picture ? 0 : 28,
          }}
        >
          <div
            style={{
              fontFamily: "Newsreader",
              fontSize: titleFontSize,
              fontWeight: 600,
              lineHeight: 1.14,
              color: OG_COLOURS.text,
            }}
          >
            {title}
          </div>
        </div>

        {/* Footer colophon */}
        <div
          style={{
            display: "flex",
            // Half a card holds only one of the two on a line.
            flexDirection: picture ? "column" : "row",
            alignItems: picture ? "flex-start" : "center",
            justifyContent: "space-between",
            gap: 10,
            width: "100%",
            paddingTop: 22,
            borderTop: `1px solid ${OG_COLOURS.rule}`,
          }}
        >
          <div
            style={{
              fontFamily: "IBM Plex Mono",
              fontSize: 19,
              letterSpacing: "0.08em",
              color: OG_COLOURS.blush,
            }}
          >
            {meta}
          </div>
          <div
            style={{
              fontFamily: "IBM Plex Mono",
              fontSize: 19,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: OG_COLOURS.gilt,
            }}
          >
            LYÓVSON.COM
          </div>
        </div>
      </div>
    </div>,
    {
      width: DEFAULT_OPEN_GRAPH_IMAGE_WIDTH,
      height: DEFAULT_OPEN_GRAPH_IMAGE_HEIGHT,
      headers: {
        // A card that lost its picture must not outlive the failure.
        "Cache-Control": imageId && !picture ? "no-store" : CACHE_CONTROL,
      },
      fonts: [
        {
          name: "Newsreader",
          data: serifFont,
          style: "normal",
          weight: 600,
        },
        {
          name: "IBM Plex Mono",
          data: monoFont,
          style: "normal",
          weight: 500,
        },
      ],
    }
  );
}
