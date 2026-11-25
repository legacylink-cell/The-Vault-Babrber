// Turns any API failure — including FastAPI's 422 detail array and non-JSON
// gateway errors — into one sentence a human can act on.
const FIELD_LABELS = {
  full_name: "Please enter your full name.",
  phone: "Please enter a valid mobile number.",
  email: "That email address doesn't look right.",
  instagram: "That Instagram handle is too long.",
  note: "That note is a little too long.",
};

export const readError = async (res) => {
  let data;
  try {
    data = await res.json();
  } catch {
    return "We couldn't reach the shop just now. Please try again in a moment.";
  }

  const { detail } = data || {};
  if (typeof detail === "string" && detail) return detail;

  if (Array.isArray(detail)) {
    for (const item of detail) {
      const field = (item?.loc || []).slice(-1)[0];
      if (FIELD_LABELS[field]) return FIELD_LABELS[field];
    }
    return "Please check the details and try again.";
  }

  return "Something went wrong. Please try again.";
};
