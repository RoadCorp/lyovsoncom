import { AppLink } from "@/components/app-link";
import { GridCard } from "@/components/grid/card";
import { GridCardSection } from "@/components/grid/card/section";
import { RubricJewel } from "@/components/topic-tag";
import type { TopicIndexEntry } from "@/utilities/get-topic";
import { postRoute, topicRoute } from "@/utilities/routes";

/** Entries on one index card: four fill a poised card cleanly. */
const TOPIC_INDEX_ENTRIES_PER_CARD = 4;

/** Columns on desktop (`g3+`), where the title plate spans two units beside the nav. */
const TOPIC_INDEX_ROW_COLUMNS = 3;

/**
 * How many index cards set `topicCount` topics: enough that none holds
 * more than four, rounded up to complete rows of three beneath the wide
 * title plate (10 topics → 3 cards of 4, 3, 3 with no sparse voids).
 */
export function topicIndexCardCount(topicCount: number): number {
  const needed = Math.ceil(topicCount / TOPIC_INDEX_ENTRIES_PER_CARD);
  if (needed <= 1) {
    return needed;
  }
  const remainder = needed % TOPIC_INDEX_ROW_COLUMNS;
  const count =
    remainder === 0 ? needed : needed + (TOPIC_INDEX_ROW_COLUMNS - remainder);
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
