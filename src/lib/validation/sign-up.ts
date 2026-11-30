import { z } from "zod";

export const NAME_MAX_LENGTH = 100;
export const PASSWORD_MIN_LENGTH = 8;
/** bcrypt only uses the first 72 bytes of a password; anything beyond is silently ignored. */
export const PASSWORD_MAX_BYTES = 72;

const byteLength = (value: string) => new TextEncoder().encode(value).length;

const nameField = (requiredMessage: string) =>
  z
    .string()
    .trim()
    .min(1, requiredMessage)
    .max(NAME_MAX_LENGTH, `Use no máximo ${NAME_MAX_LENGTH} caracteres`);

/**
 * Shared between the client (form validation) and the API (input validation),
 * so both layers always enforce the same rules.
 */
export const signUpSchema = z
  .object({
    firstName: nameField("Informe seu primeiro nome"),
    lastName: nameField("Informe seu sobrenome"),
    email: z
      .string()
      .trim()
      .min(1, "Informe seu e-mail")
      .pipe(z.email("Informe um e-mail válido")),
    password: z
      .string()
      .min(
        PASSWORD_MIN_LENGTH,
        `A senha deve ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres`,
      )
      .refine(
        (value) => byteLength(value) <= PASSWORD_MAX_BYTES,
        "A senha está muito longa",
      ),
    confirmPassword: z.string().min(1, "Confirme sua senha"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não conferem",
    path: ["confirmPassword"],
  });

export type SignUpFormValues = z.input<typeof signUpSchema>;
export type SignUpInput = z.output<typeof signUpSchema>;
