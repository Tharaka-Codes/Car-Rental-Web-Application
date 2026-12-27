// Never trust the incoming Host header to authorize a preview.
export const preview =
  process.env.NODE_ENV === "development" && process.env.DEV_PREVIEW_URL
    ? new URL(process.env.DEV_PREVIEW_URL)
    : undefined;
