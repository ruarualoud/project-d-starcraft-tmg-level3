// Progress is a replaceable projection. Decisions and signed receipts have their own ledgers.
export function createPpoProgressWriter(write) {
  let pending = null;
  let running = null;
  let failure = null;

  async function drain() {
    try {
      while (pending !== null) {
        const snapshot = pending;
        pending = null;
        await write(snapshot);
      }
    } catch (error) {
      failure = error;
      pending = null;
    } finally {
      running = null;
    }
  }

  return {
    publish(snapshot) {
      if (failure) throw failure;
      pending = snapshot;
      running ??= Promise.resolve().then(drain);
    },
    async finish() {
      await running;
      if (failure) throw failure;
    },
  };
}
