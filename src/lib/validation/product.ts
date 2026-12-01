import { z } from "zod";
import { isValidProductCursor } from "@/lib/product-cursor";

// Marketplace titles (e.g. Amazon) often go beyond 120 characters.
export const PRODUCT_NAME_MAX_LENGTH = 255;
export const PRODUCT_DESCRIPTION_MAX_LENGTH = 500;
export const PRODUCT_URL_MAX_LENGTH = 2048;

/** Maximum number of products in one `POST /api/v1/products` request. */
export const PRODUCTS_BATCH_MAX = 100;

export const PRODUCTS_PAGE_SIZE_DEFAULT = 12;
export const PRODUCTS_PAGE_SIZE_MAX = 50;

const httpUrl = (message: string) =>
  z
    .string(message)
    .trim()
    .max(PRODUCT_URL_MAX_LENGTH, "URL muito longa")
    .pipe(z.url({ protocol: /^https?$/, error: message }));

/** Turns `undefined`, `null` and blank strings into `null`. */
const optionalText = <T extends z.ZodType<string>>(schema: T) =>
  z
    .union([z.literal(""), schema])
    .nullish()
    .transform((value) => (value ? value : null));

/** One item of the `POST /api/v1/products` body (a JSON array). */
export const createProductSchema = z.object(
  {
    name: z
      .string("Informe o nome do produto")
      .trim()
      .min(1, "Informe o nome do produto")
      .max(
        PRODUCT_NAME_MAX_LENGTH,
        `Use no máximo ${PRODUCT_NAME_MAX_LENGTH} caracteres`,
      ),
    externalLink: httpUrl("Informe uma URL http(s) válida"),
    imageUrl: optionalText(httpUrl("Informe uma URL http(s) válida")),
    description: optionalText(
      z
        .string("A descrição deve ser um texto")
        .trim()
        .max(
          PRODUCT_DESCRIPTION_MAX_LENGTH,
          `Use no máximo ${PRODUCT_DESCRIPTION_MAX_LENGTH} caracteres`,
        ),
    ),
  },
  "Envie cada produto como um objeto",
);

export type CreateProductInput = z.output<typeof createProductSchema>;

/** Query string of `GET /api/v1/products`. */
export const listProductsQuerySchema = z.object({
  limit: z.coerce
    .number("Informe um número")
    .int("Informe um número inteiro")
    .min(1, `Use um valor entre 1 e ${PRODUCTS_PAGE_SIZE_MAX}`)
    .max(
      PRODUCTS_PAGE_SIZE_MAX,
      `Use um valor entre 1 e ${PRODUCTS_PAGE_SIZE_MAX}`,
    )
    .default(PRODUCTS_PAGE_SIZE_DEFAULT),
  cursor: z.string().refine(isValidProductCursor, "Cursor inválido").optional(),
});

export type ListProductsQuery = z.output<typeof listProductsQuerySchema>;
