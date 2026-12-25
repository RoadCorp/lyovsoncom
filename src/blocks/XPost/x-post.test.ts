import { describe, expect, it } from "vitest";
import { parseOEmbed } from "./x-post";

const embed = (html: string) =>
  parseOEmbed({
    author_name: "Theo - t3.gg",
    author_url: "https://x.com/theo",
    html,
    url: "https://x.com/theo/status/1",
  });

describe("X post embeds", () => {
  it("reads the author, text, links and date out of X's markup", () => {
    expect(
      embed(
        '<blockquote class="twitter-tweet" data-dnt="true"><p lang="en" dir="ltr">I&#39;ve said &quot;1 &lt; 2&quot; &amp;amp; more.<br><br>Play it. <a href="https://t.co/a?b=1&amp;c=2">https://t.co/a</a></p>&mdash; Theo - t3.gg (@theo) <a href="https://x.com/theo/status/1?ref_src=twsrc%5Etfw">November 14, 2023</a></blockquote>\n\n'
      )
    ).toEqual({
      dir: "ltr",
      handle: "theo",
      lang: "en",
      name: "Theo - t3.gg",
      parts: [
        { text: `I've said "1 < 2" &amp; more.\n\nPlay it. ` },
        { href: "https://t.co/a?b=1&c=2", text: "https://t.co/a" },
      ],
      postedAt: "14 Nov 2023",
      url: "https://x.com/theo/status/1",
    });
  });

  it("links only to https addresses and drops any other markup", () => {
    const { parts } = embed(
      '<blockquote><p>Hi <b>there</b> <a href="javascript:alert(1)">click</a></p></blockquote>'
    );
    expect(parts).toEqual([{ text: "Hi there click" }]);
  });
});
