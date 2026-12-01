type ApiError = {
  data?: { code?: string } | null;
};

export type ProductFeedbackErrorMessage = {
  title: string;
  description: string;
  /** The person must sign in again to publish. */
  requiresSignIn: boolean;
};

/** Maps an API error to a user-facing message (pt-BR) that says what to do next. */
export function getProductFeedbackErrorMessage(
  error: ApiError,
): ProductFeedbackErrorMessage {
  switch (error.data?.code) {
    case "UNAUTHORIZED":
      return {
        title: "Sua sessão expirou",
        description: "Entre novamente para publicar sua avaliação.",
        requiresSignIn: true,
      };
    case "NOT_FOUND":
      return {
        title: "Produto não encontrado",
        description:
          "Este produto não está mais disponível, então a avaliação não foi publicada.",
        requiresSignIn: false,
      };
    case "BAD_REQUEST":
      return {
        title: "Avaliação não publicada",
        description: "Corrija os campos marcados e tente de novo.",
        requiresSignIn: false,
      };
    default:
      return {
        title: "Avaliação não publicada",
        description:
          "Houve uma falha no servidor. Seu texto continua aqui; tente de novo em alguns minutos.",
        requiresSignIn: false,
      };
  }
}
