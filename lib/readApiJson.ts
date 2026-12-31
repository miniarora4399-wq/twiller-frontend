type ApiMessage = { message?: string; language?: string };

export async function readApiJson(response: Response): Promise<ApiMessage> {
  const body = await response.text();
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    if (response.status === 429) throw new Error("Too many requests. Please try again later.");
    throw new Error("The server returned an unexpected response. Please try again later.");
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("The server returned an unexpected response. Please try again later.");
  }
  return data as ApiMessage;
}
