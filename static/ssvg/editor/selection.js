// Shared editor selection state.
//
// There is one selection model for semantic records and Links. Callers may read
// current state, but all mutations go through this service.

export class EditorSelection {
  constructor() {
    this.records = new Set();
    this.linkRef = null;
  }

  replaceRecords(refs = []) {
    this.records = new Set(refs);
    this.linkRef = null;
    return this.records;
  }

  clearRecords() {
    this.records.clear();
    return this.records;
  }

  clearLink() {
    this.linkRef = null;
  }

  clearAll() {
    this.records.clear();
    this.linkRef = null;
  }

  selectLink(ref) {
    this.records.clear();
    this.linkRef = ref ?? null;
    return this.linkRef;
  }

  toggleRecord(ref) {
    this.linkRef = null;
    if (this.records.has(ref)) this.records.delete(ref);
    else this.records.add(ref);
    return this.records.has(ref);
  }

  hasRecord(ref) {
    return this.records.has(ref);
  }

  singleRecordRef() {
    return this.records.size === 1 ? this.records.values().next().value : null;
  }

  remapRecords(refMap) {
    if (!(refMap instanceof Map) || refMap.size === 0) return;
    this.records = new Set([...this.records].map(ref => refMap.get(ref) ?? ref));
  }
}
