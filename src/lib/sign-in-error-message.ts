type ApiError = {
  data?: { code?: string } | null;
};

/**
 * Maps a sign-in API error to a user-facing message (pt-BR). Credential
 * failures stay generic: they never say whether the email or the password
 * was wrong.
 */
export function getSignInErrorMessage(error: ApiError): string {
  switch (error.data?.code) {
    case "UNAUTHORIZED":
      return "Email ou senha inválidos.";
    case "BAD_REQUEST":
      return "Alguns campos estão inválidos. Corrija os campos marcados e tente de novo.";
    default:
      return "Não foi possível entrar agora. Tente novamente.";
  }
}
