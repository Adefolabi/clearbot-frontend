import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { RunStoppedNotice, stoppedMidway } from "./RunStoppedNotice";

const render = (completedBefore: number, totalCourses: number) =>
  renderToStaticMarkup(
    <RunStoppedNotice completedBefore={completedBefore} totalCourses={totalCourses} />,
  );

describe("RunStoppedNotice", () => {
  it("tells the student not to panic and that retrying is free", () => {
    const html = render(3, 8);
    expect(html).toContain("Don&#x27;t panic");
    expect(html).toContain("retrying costs nothing");
    expect(html).toContain('role="status"');
  });

  it("says finished courses are kept when the run stopped midway", () => {
    const html = render(3, 8);
    expect(html).toContain("The 3 courses already done are saved");
    expect(html).toContain("pick up the remaining courses");
  });

  it("uses the singular for one finished course", () => {
    expect(render(1, 5)).toContain("The 1 course already done");
  });

  it("just offers a fresh start when nothing was done yet", () => {
    const html = render(0, 8);
    expect(html).not.toContain("already done");
    expect(html).toContain("start again");
  });

  it("is styled as info, not an error", () => {
    const html = render(3, 8);
    expect(html).not.toContain("var(--error)");
    expect(html).not.toContain("var(--warning)");
  });

  it("detects a midway stop", () => {
    expect(stoppedMidway(3, 8)).toBe(true);
    expect(stoppedMidway(0, 8)).toBe(false);
    expect(stoppedMidway(8, 8)).toBe(false);
  });
});
