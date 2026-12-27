// A trusted private host must attach the durable Avante inbox in this process.
// The public serverless deployment has no worker or private volume.
let inbox;

export function connectPrivateEdits(store) {
  inbox = store;
}

export async function privateEdit(update) {
  const m = update.message;
  const upload = m?.video && /^\/edit\b/.test(m.caption);
  if (!upload && m?.text !== "/cancel_edit") return null;
  const ignored = new Response(null, { status: 204 });
  if (m.chat?.type !== "private" || m.from?.id !== m.chat.id || m.from?.is_bot ||
      m.forward_origin || (inbox && inbox.owner !== m.chat.id)) return ignored;
  try {
    if (!inbox) return new Response(null, { status: 503 });
    await inbox.accept(update);
    return ignored;
  } catch {
    // No in-memory "seen" mark on this path. Telegram can retry a failed commit.
    return new Response(null, { status: 503 });
  }
}
