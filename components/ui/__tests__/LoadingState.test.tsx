import { render, screen } from "@testing-library/react-native";

import { LoadingState } from "../LoadingState";

describe("LoadingState", () => {
  it("shows the label when given one", async () => {
    await render(<LoadingState label="Loading rides…" />);
    expect(screen.getByText("Loading rides…")).toBeOnTheScreen();
  });

  it("renders no text without a label", async () => {
    await render(<LoadingState />);
    expect(screen.queryByText(/./)).toBeNull();
  });
});
