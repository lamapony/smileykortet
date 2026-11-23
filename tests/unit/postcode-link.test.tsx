// A unit's postcode links to its postcode page; a postcode that is not 4 digits (the "ukendt" shard) has no page.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { PostcodeLink } from "@/components/PostcodeLink";

describe("PostcodeLink", () => {
  it("links a 4-digit postcode to /postnummer/<nr> with postcode and town as the text", () => {
    const html = renderToStaticMarkup(<PostcodeLink postcode="8000" city="Aarhus C" />);
    expect(html).toContain('href="/postnummer/8000"');
    expect(html).toMatch(/>8000 Aarhus C<\/a>$/);
  });

  it("keeps an unknown postcode as plain text", () => {
    expect(renderToStaticMarkup(<PostcodeLink postcode="0" city="Mangler oplysning" />)).toBe("0 Mangler oplysning");
  });
});
