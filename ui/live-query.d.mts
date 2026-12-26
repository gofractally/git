import type { Access, Policy } from "./git-exchange.mjs";

export interface GitCatalog extends Policy {
  repositories: string[];
  repository: {
    name: string;
    bytes: bigint;
    refs: {branch: string; oid: string}[];
    grants: {app: string; access: Access}[];
  } | null;
}
export const query: {
  request(variables: {name: string}): Uint8Array;
  read(answer: Uint8Array): {data?: GitCatalog; errors?: {message: string}[]};
};
