import { describe, expect, mock, test } from "bun:test";
import { fetchProductPage } from "./fetch-product-page";

const page = { items: [], nextCursor: null };

describe("fetchProductPage", () => {
  test("requests the first page without a cursor", async () => {
    const fetcher = mock(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        Response.json(page),
    );

    expect(
      await fetchProductPage({
        limit: 12,
        cursor: null,
        fetcher: fetcher as unknown as typeof fetch,
      }),
    ).toEqual(page);
    expect(fetcher.mock.calls[0]?.[0]).toBe("/api/v1/products?limit=12");
  });

  test("sends the cursor of the next page", async () => {
    const fetcher = mock(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        Response.json(page),
    );

    await fetchProductPage({
      limit: 12,
      cursor: "abc_-",
      fetcher: fetcher as unknown as typeof fetch,
    });

    expect(fetcher.mock.calls[0]?.[0]).toBe(
      "/api/v1/products?limit=12&cursor=abc_-",
    );
  });

  test("throws when the API does not answer 200", async () => {
    const fetcher = mock(
      async (_input: RequestInfo | URL, _init?: RequestInit) =>
        new Response("{}", { status: 500 }),
    );

    await expect(
      fetchProductPage({
        limit: 12,
        cursor: null,
        fetcher: fetcher as unknown as typeof fetch,
      }),
    ).rejects.toThrow("HTTP 500");
  });
});
