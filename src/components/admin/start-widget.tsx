import { Button } from "@payloadcms/ui";
import type { WidgetServerProps } from "payload";
import { formatAdminURL } from "payload/shared";
import "./start-widget.css";

/**
 * The two things an editor comes here to do. Plain anchors: opening a create
 * page makes a draft, so nothing may load one ahead of the click.
 */
export function StartWidget({ req }: WidgetServerProps) {
  const createUrl = (slug: string) =>
    formatAdminURL({
      adminRoute: req.payload.config.routes.admin,
      path: `/collections/${slug}/create`,
    });

  return (
    <div className="start-widget">
      <Button
        el="anchor"
        icon="plus"
        iconPosition="left"
        margin={false}
        size="large"
        url={createUrl("posts")}
      >
        Write a post
      </Button>
      <Button
        buttonStyle="secondary"
        el="anchor"
        icon="plus"
        iconPosition="left"
        margin={false}
        size="large"
        url={createUrl("activities")}
      >
        Log an activity
      </Button>
    </div>
  );
}
