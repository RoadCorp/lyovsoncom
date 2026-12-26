import type { CollectionSlug, Where, WidgetServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import { formatShortDate } from "@/utilities/date";
import "./work-widget.css";

interface WorkList {
  collection: Extract<CollectionSlug, "activities" | "posts">;
  date: "createdAt" | "startedAt" | "updatedAt";
  empty: string;
  title: string;
  where: Where;
}

// Opening a create page autosaves an empty draft, so each list asks for a name.
const LISTS: WorkList[] = [
  {
    title: "Drafts",
    empty: "No drafts.",
    collection: "posts",
    date: "updatedAt",
    where: {
      and: [
        { _status: { equals: "draft" } },
        { title: { exists: true } },
        { title: { not_equals: "" } },
      ],
    },
  },
  {
    title: "In progress",
    empty: "Nothing on the go.",
    collection: "activities",
    date: "startedAt",
    where: {
      and: [
        { reference: { exists: true } },
        { finishedAt: { exists: false } },
        { abandoned: { not_equals: true } },
      ],
    },
  },
  {
    title: "Last logged",
    empty: "Nothing logged yet.",
    collection: "activities",
    date: "createdAt",
    where: { reference: { exists: true } },
  },
];

/**
 * What is unfinished and what came last. Payload's own query widget reads the
 * published row, which an autosaved draft never reaches; `draft: true` reads
 * each document's latest version.
 */
export async function WorkWidget({ req }: WidgetServerProps) {
  const { payload, user } = req;
  const lists = await Promise.all(
    LISTS.map(async ({ collection, date, where, ...list }) => {
      const { docs } = await payload.find({
        collection,
        depth: 0,
        draft: true,
        limit: 5,
        overrideAccess: false,
        pagination: false,
        sort: `-${date}`,
        user,
        where,
      });
      return {
        ...list,
        items: docs.map((doc) => ({
          date: formatShortDate(
            (doc as Partial<Record<typeof date, string>>)[date]
          ),
          href: formatAdminURL({
            adminRoute: payload.config.routes.admin,
            path: `/collections/${collection}/${doc.id}`,
          }),
          id: doc.id,
          title: doc.title,
        })),
      };
    })
  );

  return (
    <div className="work-widget">
      {lists.map(({ empty, items, title }) => (
        <section className="work-widget__list" key={title}>
          <h2>{title}</h2>
          {items.length > 0 ? (
            <ul>
              {items.map((item) => (
                <li key={item.id}>
                  <a href={item.href}>
                    <span>{item.title}</span>
                    {item.date ? <time>{item.date}</time> : null}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p>{empty}</p>
          )}
        </section>
      ))}
    </div>
  );
}
