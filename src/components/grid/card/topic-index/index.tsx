import { AppLink } from "@/components/app-link";
import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import { RubricJewel } from "@/components/topic-tag";
import type { TopicIndexEntry } from "@/utilities/get-topic";
import { postRoute, topicRoute } from "@/utilities/routes";

/** Entries on one index card: four fill a square on a phone and on g1+. */
const TOPIC_INDEX_ENTRIES_PER_CARD = 4;

/** The page's other units: the nav and the title plate. */
const TOPIC_INDEX_PAGE_UNITS = 2;

/**
 * How many index cards set `topicCount` topics: enough that none holds
 * more than four, and, with the nav and the title plate, a count that
 * fills rows of two (g2) and of three (g3 on): 4, 10, 16 cards. A single
 * card sets four topics or fewer.
 */
export function topicIndexCardCount(topicCount: number): number {
  const needed = Math.ceil(topicCount / TOPIC_INDEX_ENTRIES_PER_CARD);
  if (needed <= 1) {
    return needed;
  }
  let count = needed;
  while ((count + TOPIC_INDEX_PAGE_UNITS) % 6 !== 0) {
    count += 1;
  }
  return Math.min(count, topicCount);
}

const plural = (count: number) => (count === 1 ? "post" : "posts");

/**
 * The topics set as a book's index, a few to a card: each topic's name in
 * the display face, a dotted leader to its number of posts, and its newest
 * post beneath in italic. The card's legend names its first and last
 * entries, as an index page's running head does.
 */
export function GridCardTopicIndex({ topics }: { topics: TopicIndexEntry[] }) {
  const first = topics.at(0);
  const last = topics.at(-1);
  if (!(first && last)) {
    return null;
  }

  return (
    <GridCard
      as="section"
      className="grid-width-3 topic-index-card"
      frameLabel={first === last ? first.name : `${first.name} – ${last.name}`}
      variant="content"
    >
      <GridCardSection className="col-span-full row-span-full flex">
        <ol className="topic-index">
          {topics.map((topic) => (
            <li className="topic-index-entry" key={topic.id}>
              <AppLink
                aria-label={`${topic.name}: ${topic.postCount} ${plural(topic.postCount)}`}
                className="topic-index-link group"
                href={topicRoute(topic.slug)}
                prefetch={false}
              >
                <RubricJewel color={topic.color} />
                <span className="topic-index-name ui-drawn-title">
                  {topic.name}
                </span>
                <span aria-hidden="true" className="topic-index-leader" />
                <span aria-hidden="true" className="topic-index-count">
                  {topic.postCount}
                </span>
              </AppLink>
              {topic.latest ? (
                <p className="topic-index-latest">
                  <span className="sr-only">Latest: </span>
                  <AppLink
                    className="card-byline-link"
                    href={postRoute(topic.latest.slug)}
                    prefetch={false}
                  >
                    {topic.latest.title}
                  </AppLink>
                </p>
              ) : null}
            </li>
          ))}
        </ol>
      </GridCardSection>
    </GridCard>
  );
}
