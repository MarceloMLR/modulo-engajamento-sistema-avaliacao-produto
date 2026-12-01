import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { createInMemoryProductRepository } from "./in-memory-product-repository";
import type { ProductRepository } from "./product-repository";
import { createProductsRouteHandlers } from "./products-route-handler";
import { buildProduct, buildProducts } from "./test-products";

const ADMIN_TOKEN = "test-admin-token-0123456789";
const URL_BASE = "http://localhost/api/v1/products";
const NANOID = /^[A-Za-z0-9_-]{21}$/;

const validItem = {
  name: "Fone X",
  externalLink: "https://example.com/fone-x",
  imageUrl: "https://images.example.com/fone-x.jpg",
  description: "Fone sem fio.",
};
const validBody = [validItem];

const itemFor = (slug: string) => ({
  name: `Produto ${slug}`,
  externalLink: `https://example.com/${slug}`,
});

const failingRepository: ProductRepository = {
  async list() {
    throw new Error("connection refused to db.internal:5432");
  },
  async findById() {
    throw new Error("connection refused to db.internal:5432");
  },
  async createMany() {
    throw new Error("connection refused to db.internal:5432");
  },
};

const get = (
  handlers: ReturnType<typeof createProductsRouteHandlers>,
  query = "",
) => handlers.GET(new Request(`${URL_BASE}${query}`));

const post = (
  handlers: ReturnType<typeof createProductsRouteHandlers>,
  body: string,
  authorization: string | null = `Bearer ${ADMIN_TOKEN}`,
) =>
  handlers.POST(
    new Request(URL_BASE, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(authorization ? { authorization } : {}),
      },
      body,
    }),
  );

let consoleError: ReturnType<typeof spyOn>;

beforeEach(() => {
  consoleError = spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  consoleError.mockRestore();
});

describe("GET /api/v1/products", () => {
  test("returns 200 with an empty list when there are no products", async () => {
    const handlers = createProductsRouteHandlers({
      getProducts: () => createInMemoryProductRepository(),
    });

    const response = await get(handlers);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ items: [], nextCursor: null });
  });

  test("paginates with limit and cursor", async () => {
    const repository = createInMemoryProductRepository(buildProducts(3));
    const handlers = createProductsRouteHandlers({
      getProducts: () => repository,
    });

    const first = await get(handlers, "?limit=2");
    expect(first.status).toBe(200);
    const firstPage = await first.json();
    expect(firstPage.items.map((item: { id: string }) => item.id)).toEqual([
      "p03",
      "p02",
    ]);
    expect(Object.keys(firstPage.items[0]).sort()).toEqual([
      "createdAt",
      "description",
      "externalLink",
      "id",
      "imageUrl",
      "name",
    ]);
    expect(typeof firstPage.nextCursor).toBe("string");

    const second = await get(
      handlers,
      `?limit=2&cursor=${encodeURIComponent(firstPage.nextCursor)}`,
    );
    const secondPage = await second.json();
    expect(secondPage.items.map((item: { id: string }) => item.id)).toEqual([
      "p01",
    ]);
    expect(secondPage.nextCursor).toBeNull();
  });

  test("uses a page size of 12 by default", async () => {
    const handlers = createProductsRouteHandlers({
      getProducts: () => createInMemoryProductRepository(buildProducts(13)),
    });

    const page = await (await get(handlers)).json();

    expect(page.items).toHaveLength(12);
    expect(page.nextCursor).not.toBeNull();
  });

  test("returns 400 for an invalid cursor", async () => {
    const handlers = createProductsRouteHandlers({
      getProducts: () => createInMemoryProductRepository(),
    });

    const response = await get(handlers, "?cursor=not-a-cursor");

    expect(response.status).toBe(400);
    const json = await response.json();
    expect(json.error.fieldErrors.cursor).toEqual(["Cursor inválido"]);
  });

  test.each(["0", "51", "abc"])("returns 400 for limit=%s", async (limit) => {
    const handlers = createProductsRouteHandlers({
      getProducts: () => createInMemoryProductRepository(),
    });

    const response = await get(handlers, `?limit=${limit}`);

    expect(response.status).toBe(400);
    expect((await response.json()).error.fieldErrors.limit).toBeDefined();
  });

  test("returns 500 without leaking internal error details", async () => {
    const handlers = createProductsRouteHandlers({
      getProducts: () => failingRepository,
    });

    const response = await get(handlers);

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("db.internal");
    expect(consoleError).toHaveBeenCalled();
  });
});

describe("POST /api/v1/products", () => {
  let repository: ReturnType<typeof createInMemoryProductRepository>;
  let handlers: ReturnType<typeof createProductsRouteHandlers>;

  beforeEach(() => {
    repository = createInMemoryProductRepository();
    handlers = createProductsRouteHandlers({
      getProducts: () => repository,
      getAdminToken: () => ADMIN_TOKEN,
    });
  });

  test("returns 201 with the generated nanoid of each product", async () => {
    const response = await post(
      handlers,
      JSON.stringify([validItem, itemFor("tv")]),
    );

    expect(response.status).toBe(201);
    const json = await response.json();
    expect(json).toEqual({
      created: [
        { index: 0, id: expect.stringMatching(NANOID) },
        { index: 1, id: expect.stringMatching(NANOID) },
      ],
      skipped: [],
      rejected: [],
    });
    expect(repository.products).toHaveLength(2);
    expect(await repository.findById(json.created[0].id)).toMatchObject(
      validItem,
    );
  });

  test("accepts only the required fields", async () => {
    const response = await post(handlers, JSON.stringify([itemFor("tv")]));

    expect(response.status).toBe(201);
    expect(repository.products[0]).toMatchObject({
      imageUrl: null,
      description: null,
    });
  });

  test("accepts names up to 255 characters", async () => {
    const response = await post(
      handlers,
      JSON.stringify([{ ...itemFor("tv"), name: "a".repeat(255) }]),
    );

    expect(response.status).toBe(201);
  });

  test("stores the valid items and reports the invalid ones", async () => {
    const response = await post(
      handlers,
      JSON.stringify([
        itemFor("a"),
        { name: "", externalLink: "ftp://example.com", imageUrl: "nope" },
        itemFor("c"),
      ]),
    );

    expect(response.status).toBe(201);
    const json = await response.json();
    expect(json.created.map(({ index }: { index: number }) => index)).toEqual([
      0, 2,
    ]);
    expect(json.rejected).toHaveLength(1);
    expect(json.rejected[0].index).toBe(1);
    expect(Object.keys(json.rejected[0].fieldErrors).sort()).toEqual([
      "externalLink",
      "imageUrl",
      "name",
    ]);
    expect(repository.products).toHaveLength(2);
  });

  test("skips links that already exist and returns 200 when nothing is new", async () => {
    repository.products.push(
      buildProduct({ id: "old", externalLink: itemFor("a").externalLink }),
    );

    const response = await post(
      handlers,
      JSON.stringify([itemFor("a"), itemFor("a")]),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      created: [],
      skipped: [
        { index: 0, reason: "already_exists" },
        { index: 1, reason: "duplicate_in_request" },
      ],
      rejected: [],
    });
    expect(repository.products).toHaveLength(1);
  });

  test("can re-send the same batch safely", async () => {
    const batch = JSON.stringify([itemFor("a"), itemFor("b")]);

    expect((await post(handlers, batch)).status).toBe(201);
    const again = await post(handlers, batch);

    expect(again.status).toBe(200);
    expect((await again.json()).skipped).toHaveLength(2);
    expect(repository.products).toHaveLength(2);
  });

  test("returns 400 with every item error when no item is valid", async () => {
    const response = await post(
      handlers,
      // n8n payload without mapping `link`/`image` to the API field names.
      JSON.stringify([{ name: "Fone", link: "https://example.com/fone" }]),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: {
        message: "No valid products in the request",
        rejected: [
          {
            index: 0,
            formErrors: [],
            fieldErrors: { externalLink: ["Informe uma URL http(s) válida"] },
          },
        ],
      },
    });
    expect(repository.products).toHaveLength(0);
  });

  test("returns 400 for a malformed JSON body", async () => {
    const response = await post(handlers, "{not json");

    expect(response.status).toBe(400);
    expect(repository.products).toHaveLength(0);
  });

  test.each([
    ["a single object", JSON.stringify(validItem)],
    ["null", "null"],
  ])("returns 400 when the body is %s", async (_, body) => {
    const response = await post(handlers, body);

    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toBe(
      "Body must be a JSON array of products",
    );
    expect(repository.products).toHaveLength(0);
  });

  test.each([
    ["empty", 0],
    ["over the limit", 101],
  ])("returns 400 when the array is %s", async (_, size) => {
    const items = Array.from({ length: size }, (_, i) => itemFor(`p${i}`));

    const response = await post(handlers, JSON.stringify(items));

    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toBe(
      "Send between 1 and 100 products",
    );
    expect(repository.products).toHaveLength(0);
  });

  test("accepts 100 products in one request", async () => {
    const items = Array.from({ length: 100 }, (_, i) => itemFor(`p${i}`));

    const response = await post(handlers, JSON.stringify(items));

    expect(response.status).toBe(201);
    expect(repository.products).toHaveLength(100);
  });

  test.each([
    ["without a token", null],
    ["with a wrong token", "Bearer wrong-token"],
    ["with a token prefix", `Bearer ${ADMIN_TOKEN.slice(0, -1)}`],
    ["with another scheme", `Basic ${ADMIN_TOKEN}`],
  ])("returns 401 %s", async (_, authorization) => {
    const response = await post(
      handlers,
      JSON.stringify(validBody),
      authorization,
    );

    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toBe("Bearer");
    expect(repository.products).toHaveLength(0);
  });

  test("checks the token before reading the body", async () => {
    const response = await post(handlers, "{not json", null);
    expect(response.status).toBe(401);
  });

  test.each([
    ["unset", undefined],
    ["empty", ""],
  ])("returns 503 when PRODUCTS_ADMIN_TOKEN is %s", async (_, token) => {
    const unconfigured = createProductsRouteHandlers({
      getProducts: () => repository,
      getAdminToken: () => token,
    });

    const response = await post(unconfigured, JSON.stringify(validBody));

    expect(response.status).toBe(503);
    expect(repository.products).toHaveLength(0);
  });

  test("reads PRODUCTS_ADMIN_TOKEN from the environment by default", async () => {
    const previous = process.env.PRODUCTS_ADMIN_TOKEN;
    process.env.PRODUCTS_ADMIN_TOKEN = "env-token";
    try {
      const fromEnv = createProductsRouteHandlers({
        getProducts: () => repository,
      });
      const response = await post(
        fromEnv,
        JSON.stringify(validBody),
        "Bearer env-token",
      );
      expect(response.status).toBe(201);
    } finally {
      if (previous === undefined) delete process.env.PRODUCTS_ADMIN_TOKEN;
      else process.env.PRODUCTS_ADMIN_TOKEN = previous;
    }
  });

  test("returns 500 without leaking internal error details", async () => {
    const failing = createProductsRouteHandlers({
      getProducts: () => failingRepository,
      getAdminToken: () => ADMIN_TOKEN,
    });

    const response = await post(failing, JSON.stringify(validBody));

    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("db.internal");
    expect(consoleError).toHaveBeenCalled();
  });
});
