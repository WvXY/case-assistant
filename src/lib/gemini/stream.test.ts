import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consumeStream } from './stream';

function bytes(text: string) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const byte of new TextEncoder().encode(text)) controller.enqueue(Uint8Array.of(byte));
      controller.close();
    },
  });
}

test('stream handles split UTF-8, CRLF, and a final line without a newline', async () => {
  const events = [];
  await consumeStream(bytes(': ping\r\ndata: {"text":"日本語"}\r\n\r\ndata:{"done":true}'), event => events.push(event));
  assert.deepEqual(events, [{ text: '日本語' }, { done: true }]);
});

test('an interrupted, malformed or failed generation is not accepted as complete', async () => {
  await assert.rejects(consumeStream(bytes('data: {"text":"draft"}\n'), () => {}), /ended early/);
  await assert.rejects(consumeStream(bytes('data: {"text":"draft'), () => {}), /Invalid response/);
  await assert.rejects(consumeStream(bytes('data: {"error":"Unexpected end of input"}'), () => {}), /Unexpected end/);
});
