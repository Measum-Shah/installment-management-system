export function getErrorMessage(err, fallback = "Something went wrong") {
  const data = err?.response?.data;
  if (data?.message) return data.message;
  if (typeof data?.error === "string") return data.error;
  if (err?.message) return err.message;
  return fallback;
}
