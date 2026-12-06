export function readTerminalResponseEvents(maxEventBytes, observe = () => {}) {
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let pending = "";
  let terminal;
  let responseId;
  let done = false;
  const terminals = new Set(["response.completed", "response.incomplete", "response.failed"]);

  function dispatch(block) {
    let eventName;
    const lines = [];
    for (const line of block.split(/\r?\n/u)) {
      if (line.startsWith("event:")) eventName = line.slice(6).trim();
      if (line.startsWith("data:")) lines.push(line.slice(5).replace(/^ /u, ""));
    }
    if (!lines.length) return;
    if (done) throw Error("data after stream end");
    const data = lines.join("\n");
    if (data === "[DONE]") {
      if (!terminal) throw Error("end marker before terminal event");
      done = true;
      return;
    }
    const event = JSON.parse(data);
    if (typeof event?.type !== "string" || (eventName && eventName !== event.type) || terminal)
      throw Error("unexpected response event");
    observe(event.type);
    if (event.type === "error") throw Error("error event");
    if (event.response) {
      if (typeof event.response.id !== "string" || (responseId && responseId !== event.response.id))
        throw Error("response identity changed");
      responseId = event.response.id;
    }
    if (terminals.has(event.type)) {
      if (event.response?.object !== "response" || event.response.status !== event.type.slice(9))
        throw Error("terminal response status mismatch");
      terminal = event.response;
    }
  }

  return {
    push(bytes) {
      pending += decoder.decode(bytes, { stream: true });
      let separator;
      while ((separator = /\r?\n\r?\n/u.exec(pending))) {
        const block = pending.slice(0, separator.index);
        if (Buffer.byteLength(block) > maxEventBytes) throw Error("event too large");
        pending = pending.slice(separator.index + separator[0].length);
        dispatch(block);
      }
      if (Buffer.byteLength(pending) > maxEventBytes) throw Error("event too large");
    },
    finish() {
      pending += decoder.decode();
      if (!terminal || pending.trim()) throw Error("incomplete event stream");
      return terminal;
    },
  };
}
