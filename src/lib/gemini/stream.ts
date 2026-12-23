/** Each server event has one JSON data line; only `done` certifies a complete draft. */
export async function consumeStream(body: ReadableStream<Uint8Array>, onEvent: (event: any) => void) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      buffer += decoder.decode(value, { stream: !done });
      const lines = buffer.split('\n');
      buffer = done ? '' : lines.pop()!;
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        let event;
        try {
          event = JSON.parse(line.slice(5));
        } catch {
          throw new Error('Invalid response stream. Please generate again.');
        }
        if (event?.error) throw new Error(event.error);
        onEvent(event);
        if (event?.done === true) return;
      }
      if (done) throw new Error('The response ended early. Please generate again.');
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
