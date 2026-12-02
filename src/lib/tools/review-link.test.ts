import { describe, expect, it } from "vitest";
import { parseReviewInput, reviewLinkForPlaceId } from "./review-link";

const PID = "ChIJN1t_tDeuEmsRUsoyG83frY4";
const LINK = `https://search.google.com/local/writereview?placeid=${PID}`;

describe("parseReviewInput", () => {
  it("builds a link from a bare Place ID", () => {
    expect(parseReviewInput(`  ${PID} `)).toEqual({ kind: "ok", link: LINK, placeId: PID, source: "place_id" });
  });

  it("normalizes Business Profile review links, with or without https", () => {
    for (const input of ["https://g.page/r/CRk7xYz123AbEBM/review", "g.page/r/CRk7xYz123AbEBM/review", "https://g.page/r/CRk7xYz123AbEBM"]) {
      expect(parseReviewInput(input)).toEqual({ kind: "ok", link: "https://g.page/r/CRk7xYz123AbEBM/review", source: "review_link" });
    }
  });

  it("reads the place ID from Google URLs", () => {
    expect(parseReviewInput(LINK)).toMatchObject({ kind: "ok", link: LINK, placeId: PID });
    expect(parseReviewInput(`https://www.google.com/maps/search/?api=1&query=Joe&query_place_id=${PID}`)).toMatchObject({ link: LINK });
    expect(parseReviewInput(`https://www.google.co.uk/maps/place/?q=place_id:x&place_id=${PID}`)).toMatchObject({ link: LINK });
  });

  it("explains links that can't become review links", () => {
    expect(parseReviewInput("https://maps.app.goo.gl/AbCdEf123")).toEqual({ kind: "error", reason: "maps_link" });
    expect(parseReviewInput("https://www.google.com/maps/place/Joe's+Plumbing/@40.7,-74.0,17z")).toEqual({ kind: "error", reason: "maps_link" });
    expect(parseReviewInput("https://g.co/kgs/AbC123")).toEqual({ kind: "error", reason: "share_link" });
    expect(parseReviewInput("https://example.com/review")).toEqual({ kind: "error", reason: "not_google" });
    expect(parseReviewInput("Joe's Plumbing Brooklyn")).toEqual({ kind: "error", reason: "unrecognized" });
    expect(parseReviewInput("short")).toEqual({ kind: "error", reason: "unrecognized" });
    expect(parseReviewInput("   ")).toEqual({ kind: "empty" });
  });

  it("rejects place IDs that would break out of the URL", () => {
    expect(parseReviewInput(`${LINK.replace(PID, "abc")}`)).toEqual({ kind: "error", reason: "share_link" });
    expect(reviewLinkForPlaceId("a&b")).toBe("https://search.google.com/local/writereview?placeid=a%26b");
  });
});
