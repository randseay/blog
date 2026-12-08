type Listener<Payload> = (payload: Payload) => void;

/** Typed publish/subscribe, so features talk without knowing about each other. */
export class EventBus<Events extends Record<string, unknown>> {
  #listeners = new Map<keyof Events, Set<Listener<never>>>();

  /** Returns an unsubscribe function. */
  on<Type extends keyof Events>(
    type: Type,
    listener: Listener<Events[Type]>,
  ): () => void {
    const listeners = this.#listeners.get(type) ?? new Set();
    listeners.add(listener);
    this.#listeners.set(type, listeners);
    return () => listeners.delete(listener);
  }

  emit<Type extends keyof Events>(type: Type, payload: Events[Type]) {
    for (const listener of this.#listeners.get(type) ?? []) {
      (listener as Listener<Events[Type]>)(payload);
    }
  }

  clear() {
    this.#listeners.clear();
  }
}
