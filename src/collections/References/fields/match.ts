import type { Field } from "payload";
import { otherReferences } from "./relations";

const MATCH_STATUSES = [
  { label: "Scheduled", value: "scheduled" },
  { label: "Live", value: "live" },
  { label: "Final", value: "final" },
] as const;

const isMatch = (data?: { type?: unknown }) => data?.type === "match";
const isOrganization = (data?: { type?: unknown }) =>
  data?.type === "organization";
const isCompetitionCandidate = (data?: { type?: unknown }) =>
  data?.type === "organization" || data?.type === "series";

/**
 * Sports fixture fields on `type: "match"` references, plus read-only reverse
 * joins on the linked competition and clubs. Clubs and competitions stay
 * `organization` (or `series`) references rather than separate collections.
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
          width: "50%",
          description: "League, cup, or tournament reference",
        },
      },
      {
        name: "round",
        type: "text",
        admin: {
          width: "25%",
          placeholder: "Matchday 13, Quarter-final",
        },
      },
      {
        name: "venue",
        type: "text",
        admin: {
          width: "25%",
          placeholder: "St. James' Park",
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
          width: "40%",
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
          width: "20%",
          description: "Score shows publicly only when Final",
        },
      },
      {
        name: "scoreHome",
        type: "number",
        label: "Home score",
        min: 0,
        admin: { width: "20%" },
      },
      {
        name: "scoreAway",
        type: "number",
        label: "Away score",
        min: 0,
        admin: { width: "20%" },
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
