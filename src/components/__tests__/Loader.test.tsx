import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import Loader from "../Loader";

describe("Loader", () => {
  it("announces loading to assistive technology", () => {
    render(<Loader />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading...");
  });

  it("accepts a custom label", () => {
    render(<Loader label="Fetching catalog..." />);
    expect(screen.getByText("Fetching catalog...")).toBeInTheDocument();
  });
});
