// Classroom Stack data is plain JSON by design. Copying through JSON also works on the reactive
// proxies UI frameworks hand us, which structuredClone and IndexedDB both refuse to copy.
export const plain = <T>(v: T): T => (v === undefined ? v : (JSON.parse(JSON.stringify(v)) as T));
