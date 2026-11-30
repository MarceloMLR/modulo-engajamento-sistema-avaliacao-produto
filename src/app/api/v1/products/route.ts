import { getProductRepository } from "@/server/products/get-product-repository";
import { createProductsRouteHandlers } from "@/server/products/products-route-handler";

// A static segment takes priority over the `[trpc]` catch segment, so
// `/api/v1/products` is served here and keeps the URL from the spec.
const handlers = createProductsRouteHandlers({
  getProducts: getProductRepository,
});

export const GET = handlers.GET;
export const POST = handlers.POST;
