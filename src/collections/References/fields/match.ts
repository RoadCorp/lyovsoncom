import type { Field } from "payload";
import { otherReferences } from "./relations";

const MATCH_STATUSES = [
  { label: "Scheduled", value: "scheduled" },
  { label: "Live", value: "live" },
  { label: "Final", value: "final" },
] as const;

const isMatch = (data?: { type?: unknown }) => data?.type === "match";
const isPlace = (data?: { type?: unknown }) => data?.type === "place";
const isEvent = (data?: { type?: unknown }) => data?.type === "event";
const hasVenue = (data?: { type?: unknown }) => isMatch(data) || isEvent(data);
const hasLocation = (data?: { type?: unknown }) =>
  isPlace(data) || isEvent(data) || isMatch(data);
const hasVenueOrLocation = (data?: { type?: unknown }) =>
  hasVenue(data) || hasLocation(data);
const isOrganization = (data?: { type?: unknown }) =>
  data?.type === "organization";
const isCompetitionCandidate = (data?: { type?: unknown }) =>
  data?.type === "organization" || data?.type === "series";

/**
 * Sports fixture fields on `type: "match"` references (plus shared venue /
 * location fields for `place` and `event` references), and read-only reverse
 * joins on the linked competition and clubs.
 */
export const matchFields: Field[] = [
  {
    type: "row",
    admin: { condition: isMatch },
    fields: [
      {
        name: "competition",
        type: "relationship",
        relationTo: "references",
        filterOptions: otherReferences({
          type: { in: ["organization", "series"] },
        }),
        admin: {
          width: "60%",
          description: "League, cup, or tournament reference",
        },
      },
      {
        name: "round",
        type: "text",
        admin: {
          width: "40%",
          placeholder: "Matchday 13, Quarter-final",
        },
      },
    ],
  },
  {
    type: "row",
    admin: { condition: hasVenueOrLocation },
    fields: [
      {
        name: "venue",
        type: "text",
        admin: {
          condition: hasVenue,
          width: "50%",
          placeholder: "St. James' Park, Royal Albert Hall",
        },
      },
      {
        name: "location",
        type: "text",
        admin: {
          condition: hasLocation,
          width: "50%",
          placeholder: "Yerevan, Armenia",
        },
      },
    ],
  },
  {
    type: "row",
    admin: { condition: isMatch },
    fields: [
      {
        name: "home",
        type: "relationship",
        label: "Home",
        relationTo: "references",
        filterOptions: otherReferences({ type: { equals: "organization" } }),
        admin: {
          width: "50%",
          description: "Home club or team (organization reference)",
        },
      },
      {
        name: "away",
        type: "relationship",
        label: "Away",
        relationTo: "references",
        filterOptions: otherReferences({ type: { equals: "organization" } }),
        admin: {
          width: "50%",
          description: "Away club or team (organization reference)",
        },
      },
    ],
  },
  {
    type: "row",
    admin: { condition: isMatch },
    fields: [
      {
        name: "kickoff",
        type: "date",
        label: "Kick-off",
        admin: {
          width: "34%",
          date: {
            pickerAppearance: "dayAndTime",
            displayFormat: "d MMM yyyy HH:mm",
          },
          description: "Scheduled kick-off time (UTC)",
        },
      },
      {
        name: "status",
        type: "select",
        options: [...MATCH_STATUSES],
        admin: {
          width: "18%",
          description: "Score shows publicly only when Final",
        },
      },
      {
        name: "scoreHome",
        type: "number",
        label: "Home score",
        min: 0,
        admin: { width: "14%" },
      },
      {
        name: "scoreAway",
        type: "number",
        label: "Away score",
        min: 0,
        admin: { width: "14%" },
      },
      {
        name: "scoreNote",
        type: "text",
        label: "Score note",
        admin: {
          width: "20%",
          placeholder: "AET, 4–3 pens",
        },
      },
    ],
  },
  // Reverse joins on competitions and clubs — virtual, zero extra columns.
  {
    name: "competitionMatches",
    type: "join",
    label: "Matches in competition",
    collection: "references",
    on: "competition",
    defaultLimit: 0,
    admin: {
      condition: isCompetitionCandidate,
    },
  },
  {
    name: "homeMatches",
    type: "join",
    label: "Home matches",
    collection: "references",
    on: "home",
    defaultLimit: 0,
    admin: {
      condition: isOrganization,
    },
  },
  {
    name: "awayMatches",
    type: "join",
    label: "Away matches",
    collection: "references",
    on: "away",
    defaultLimit: 0,
    admin: {
      condition: isOrganization,
    },
  },
];
