import type { Snapshot, Repository } from "./git.mjs";
export function openGitStore(db: IDBDatabase): {read(name: string): Promise<Snapshot>};
export function sameRepo(a: Snapshot, b: Snapshot): boolean;
export function storeError(transaction: IDBTransaction): Error;
export function writeRepo(store: IDBObjectStore, name: string, next: Repository, previous: Snapshot): void;
