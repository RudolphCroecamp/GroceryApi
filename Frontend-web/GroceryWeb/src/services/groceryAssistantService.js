
import API_BASE_URL_main from '../config';
const assistent_url = `${API_BASE_URL_main}/api/ai/grocery-assistant`

export async function askGroceryAssistant(prompt, productSearch = null) {
  const response = await fetch(assistent_url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      prompt,
      productSearch,
    }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message || `Grocery assistant request failed (${response.status})`
    );
  }

  return data;
}
