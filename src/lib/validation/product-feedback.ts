import { z } from "zod";

export const SCORE_MIN = 1;
export const SCORE_MAX = 5;
export const COMMENT_MIN_LENGTH = 3;
export const COMMENT_MAX_LENGTH = 1000;
/** Product ids are nanoids (21 chars); the cap only rejects absurd input early. */
const PRODUCT_ID_MAX_LENGTH = 64;

/**
 * Counts characters the way Postgres `char_length` does (Unicode code points),
 * so an emoji counts as one character in the form, the API and the database.
 */
export const commentLength = (value: string) => [...value].length;

/**
 * Shared between the client (form validation) and the API (input validation),
 * so both layers always enforce the same rules. Unknown keys (e.g. a
 * `createdBy` sent by a client) are stripped: the author always comes from the
 * session.
 */
export const productFeedbackSchema = z.object({
  productId: z
    .string("Produto inválido")
    .trim()
    .min(1, "Produto inválido")
    .max(PRODUCT_ID_MAX_LENGTH, "Produto inválido"),
  score: z
    .number("Escolha uma nota de 1 a 5")
    .int("Escolha uma nota de 1 a 5")
    .min(SCORE_MIN, "Escolha uma nota de 1 a 5")
    .max(SCORE_MAX, "Escolha uma nota de 1 a 5"),
  comment: z
    .string("Escreva um comentário")
    .trim()
    .refine((value) => commentLength(value) > 0, "Escreva um comentário")
    .refine(
      (value) =>
        commentLength(value) === 0 ||
        commentLength(value) >= COMMENT_MIN_LENGTH,
      `Escreva pelo menos ${COMMENT_MIN_LENGTH} caracteres`,
    )
    .refine(
      (value) => commentLength(value) <= COMMENT_MAX_LENGTH,
      `Use no máximo ${COMMENT_MAX_LENGTH} caracteres`,
    ),
});

export type ProductFeedbackFormValues = z.input<typeof productFeedbackSchema>;
export type ProductFeedbackInput = z.output<typeof productFeedbackSchema>;
