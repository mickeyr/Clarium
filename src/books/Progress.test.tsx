import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { ReadingStatus } from "../api";
import { StatusBadge } from "./Progress";

describe("StatusBadge", () => {
  it.each<[ReadingStatus, string]>([
    ["not_started", "Not started"],
    ["reading", "Reading"],
    ["finished", "Finished"],
  ])("shows %s as a text label with a decorative icon", (status, label) => {
    render(<StatusBadge status={status} />);
    const badge = screen.getByText(label);
    expect(badge.querySelector("svg[aria-hidden='true']")).not.toBeNull();
  });
});
