# API reference

The API explorer shows parameter types, examples and return values. The descriptions in this reference apply to the schema versions bundled with this release.

## Reading the types

A question mark marks an optional value. In a GraphQL query, an exclamation mark means a value must be present. Square brackets describe a list. In a service signature, `u32` and `u64` are unsigned integers. Preserve all digits when passing a 64-bit ID through JavaScript.

## Actions

### getKey

`getKey(account: AccountNumber, key: string) → KeyRecord?`

Check whether one account endorsed the public key found in a Git signature.

- **account**  Psibase account whose public endorsements to check.
- **key**  One OpenSSH ecdsa-sha2-nistp256 public key line. Whitespace and any trailing comment are ignored.

**Returns**  The matching endorsement, including its revocation block if present. A valid key with no match returns null.

### getKeys

`getKeys(account: AccountNumber) → [KeyRecord]`

Look up an account’s public Git signing history. Check revoked before treating a key as current.

- **account**  Psibase account whose public endorsements to check.

**Returns**  Every key that account registered, including revoked ones. An account with no records yields an empty list.

### registerKey

`registerKey(key: string)`

Publish a Git signing key for the transaction sender. A recorded key cannot be registered again by that account, even after revocation.

- **key**  One OpenSSH ecdsa-sha2-nistp256 public key line. Whitespace and any trailing comment are ignored.

**Returns**  No payload. The new record identifies the sender and registration block. This grants no transaction authority.

### revokeKey

`revokeKey(key: string)`

Permanently withdraw the sender’s endorsement of one key. The key must be current and registered by the sender.

- **key**  One OpenSSH ecdsa-sha2-nistp256 public key line. Whitespace and any trailing comment are ignored.

**Returns**  No payload. The record retains its registration block and gains a revocation block. Use a fresh key for rotation.

### serveSys

`serveSys(request: HttpRequest) → HttpReply?`

Route an HTTP request to the public Git key directory’s PQL query service.

- **request**  HTTP method, host, target, content type, headers and body as received by the service.

**Returns**  An HTTP response for a recognized request, or null when this handler does not serve the route.

## Client

### public_key

`public_key() → String`

Read the active account’s Vault Git key. A caller outside Git must already have access to at least one local repository.

**Returns**  The OpenSSH public key line to display or pass as expected when requesting a signature.

### sign_commit

`sign_commit(repository: String, expected: String, payload: Vec<u8>) → String`

Ask Vault to sign one commit for a writable repository. Each signature requires approval.

- **repository**  Exact local repository name, including the app prefix for names such as pside/tickets.
- **expected**  Exact public key returned by public_key. A key change must interrupt signing.
- **payload**  Exact unsigned Git commit body bytes, preserving line endings and excluding the object header and signature.

**Returns**  An armored SSH signature. Insert it as a folded gpgsig header before calculating the commit ID.

### sign_tag

`sign_tag(repository: String, expected: String, payload: Vec<u8>) → String`

Ask Vault to sign one annotated tag for a writable repository. Each signature requires approval.

- **repository**  Exact local repository name, including the app prefix for names such as pside/tickets.
- **expected**  Exact public key returned by public_key. A key change must interrupt signing.
- **payload**  Exact unsigned Git tag body bytes, preserving line endings and excluding the object header and signature.

**Returns**  An armored SSH signature. Append it to the tag body before calculating the object ID.

### shared_repositories

`shared_repositories() → Vec<String>`

Watch the Git repositories the owner shared with the calling app. Git identifies the caller from the authenticated plugin.

**Returns**  Names the app can currently read, including writable repositories. Replace the previous list when a grant changes.

### live

`live(query: Vec<u8>) → Live`

Subscribe the Git view to local repository metadata and pending permission requests for the signed-in account and network.

- **query**  Prepared PQL query bytes with bound arguments. Select at most one distinct repository name per query.

**Returns**  A packed initial selection followed by changed results. Object contents and partial uploads are excluded.

```
Prepare { repositories creators requests { app access name } } before subscribing.
```

### repository

`repository(request: String) → String`

Read or update the caller’s local Git objects and branches. Upload each blob, then its tree and commit, before advancing the branch. Existing branches require a fast-forward from the expected head.

- **request**  JSON text up to 512 KiB with op and operation fields. Use list, request, create, refs, has, get, put or advance. Git’s own view can also manage access with permissions, dismiss, allowCreate and grant. Object requests use name and a 40-character lowercase hex oid.

**Returns**  JSON text specific to op. refs includes name, refs, bytes and write. get supplies kind, size and base64 data from a byte offset. put accepts up to 192 KiB per chunk and 8 MiB per object, returning the next offset or final oid.

```
{"op":"refs","name":"pside/tickets"}
To create main, send advance with name, branch:"main", oid and expected:null. To update it, supply the old oid as expected and a path of parent IDs from the new tip back to that old oid.
```

### registered_keys

`registered_keys(account: String) → String`

Read the public signing directory through Git’s client plugin.

- **account**  Psibase account name, 1–64 lowercase letters, digits or hyphens.

**Returns**  JSON array of account, key, registered and revoked fields. Block numbers indicate publication and revocation. A null revoked value means current.

### publish_key

`publish_key(expected: String, revoke: bool)`

Submit a public key registration or revocation from Git’s own view.

- **expected**  For registration, the exact active Vault public key. For revocation, the previously registered public key to withdraw.
- **revoke**  False registers the active key. True permanently revokes the selected endorsement.

**Returns**  No payload after transaction submission. Query registered_keys to read the resulting record.

### cmd_create

`cmd_create(name: String) → Progress`

Create an empty repository in the current account’s local Git catalog.

- **name**  New name, 1–96 ASCII letters, digits, dots, underscores or hyphens. Begin with a letter or digit. Avoid consecutive dots and a trailing dot or .lock.

**Returns**  One terminal line with JSON metadata including the empty branch map.

```
clpsi git create tickets
```

### cmd_grant

`cmd_grant(name: String, app: String, access: String) → Progress`

Change one app’s permission on an existing local repository.

- **name**  Exact local repository name, including the app prefix for names such as pside/tickets.
- **app**  Canonical app account name, such as pside. Omit the @ prefix.
- **access**  Use read to inspect objects, write to also add objects and advance branches, or none to remove the grant.

**Returns**  Updated repository metadata and account grants as a JSON line.

```
clpsi git grant tickets pside write
```

### cmd_repo

`cmd_repo(request: String) → Progress`

Run a Git repository operation as the owner from the terminal.

- **request**  JSON text up to 512 KiB with op and operation fields. Use list, request, create, refs, has, get, put or advance. Git’s own view can also manage access with permissions, dismiss, allowCreate and grant. Object requests use name and a 40-character lowercase hex oid.

**Returns**  One line containing the operation’s JSON result.

```
clpsi git repo '{"op":"refs","name":"tickets"}'
```

### cmd_help

`cmd_help() → Progress`

Show the Git commands available in clpsi.

**Returns**  Usage lines for repositories, branches, permissions and signing.

### cmd_repositories

`cmd_repositories() → Progress`

List the active account’s repositories in the current local Git store.

**Returns**  One repository name per line, including app-created names.

### cmd_history

`cmd_history(name: String) → Progress`

Traverse each branch’s reachable commit history. Shared ancestors appear only once.

- **name**  Exact local repository name, including the app prefix for names such as pside/tickets.

**Returns**  Each branch name and full tip ID followed by 12-character commit IDs and subjects of up to 160 characters.

```
clpsi git history tickets
```

### cmd_key

`cmd_key() → Progress`

Print the public Git signing key associated with the current Vault account.

**Returns**  One OpenSSH public key line.

```
clpsi git key
```

## Queries

### creators

`creators: [String!]!`

Find apps allowed to create repositories under their own account prefix.

**Returns**  App account names. Creation permission is separate from grants on existing repositories.

### repositories

`repositories: [String!]!`

List repositories on this device for the current Home account and network.

**Returns**  All local repository names, including namespaced ones.

### repository

`repository(name: String!): Selected`

Inspect a single local repository without fetching Git objects.

- **name**  Exact local repository name, including the app prefix for names such as pside/tickets. Use an empty string to clear the selection.

**Returns**  Name, stored object bytes, branch tips and app grants, or null for an empty or missing selection.

```
{ repository(name:"pside/tickets") { bytes refs { branch oid } grants { app access } } }
```

### requests

`requests: [Request!]!`

Review outstanding app requests to create or access repositories.

**Returns**  At most one pending request per app. A request alone grants no access.

### key

`key(account: AccountNumber!, key: String!): KeyRecord`

Check one account’s public Git key endorsement on chain.

- **account**  Psibase account whose public endorsements to check.
- **key**  One OpenSSH ecdsa-sha2-nistp256 public key line. Whitespace and any trailing comment are ignored.

**Returns**  The matching endorsement, including its revocation block if present. A valid key with no match returns null.

### keys

`keys(account: AccountNumber!): [KeyRecord!]!`

Inspect all public signing keys an account has endorsed on chain.

- **account**  Psibase account whose public endorsements to check.

**Returns**  Every key that account registered, including revoked ones. An account with no records yields an empty list.

```
{ keys(account:"alice") { key registered revoked } }
```

## Tables

### KeyTable

`KeyTable: KeyRow`

Persistent on-chain directory of public Git signing keys. Each account and canonical key pair can occur only once.

**Returns**  Rows keyed by the account and SHA-256 digest of the canonical public key line. Revocation updates the row in place.

## Types

### AccountNumber

`AccountNumber = { value: u64 }`

A Psibase account identity in the service ABI.

**Returns**  value is the account name’s packed unsigned 64-bit representation. Use the account codec for conversions.

### KeyRecord

`KeyRecord = { account: AccountNumber, key: string, registered: u32, revoked: u32? }`

Public evidence that an account endorsed a Git signing key.

**Returns**  account identifies the endorser and key is the canonical OpenSSH line. registered and revoked are block numbers. A missing revoked value means current.

### KeyRow

`KeyRow = { account: AccountNumber, index: hex, key: string, registered: u32, revoked: u32? }`

Storage form of one account’s Git signing endorsement.

**Returns**  index is the 32-byte SHA-256 of key, the canonical OpenSSH line. account and index form the primary key. registered and optional revoked record block numbers.

### HttpHeader

`HttpHeader = { name: string, value: string }`

One HTTP metadata field from a request or reply.

**Returns**  name is the header name and value is its text content.

### HttpReply

`HttpReply = { status: u16 = 200, contentType: string, body: hex, headers: [HttpHeader] }`

Response sent by the Git directory’s HTTP handler.

**Returns**  status defaults to 200. contentType describes the body bytes, represented as hex in JSON. headers contains additional response fields.

### HttpRequest

`HttpRequest = { host: string, method: string, target: string, contentType: string, headers: [HttpHeader], body: hex }`

Incoming HTTP request to the Git query service.

**Returns**  host and target select the destination, method is the HTTP verb, and contentType and headers describe the body bytes, represented as hex in JSON.

## Client types

### Live

`{ block: u32, pending: bool, followed: bool, answer: Vec<u8> }`

One live query result. Decode answer with the same prepared PQL selection used to make the request.

**Returns**  block is the source block number, zero for a local answer. pending marks unconfirmed changes. followed indicates automatic updates. answer holds the packed result bytes.

### Progress

`{ lines: Vec<String>, done: bool }`

One batch of terminal output from a command.

**Returns**  Print lines in order. A true done flag ends the command. Otherwise wait for the next batch.

## GraphQL types

### Branch

`type Branch { branch: String! oid: String! }`

A named local branch and its current commit.

**Returns**  branch is the short ref name, such as main. oid is the tip’s 40-character lowercase hexadecimal Git object ID.

### Grant

`type Grant { app: String! access: String! }`

An app’s current access to the selected repository.

**Returns**  app identifies the caller. access is read or write. Removing a grant removes this entry.

### Request

`type Request { app: String! access: String! name: String! }`

An app’s pending request for local Git access.

**Returns**  app is the authenticated sender. access is create, read or write. name is the proposed repository, or empty when unspecified.

### Selected

`type Selected { name: String! bytes: UInt64! refs: [Branch!]! grants: [Grant!]! }`

Metadata for one repository selected by the Git view.

**Returns**  name identifies the repository. bytes counts stored object data, refs lists branch tips, and grants lists app permissions.

### UInt64

`scalar UInt64`

Unsigned 64-bit count used for repository storage size.

**Returns**  An exact number of bytes. Preserve integer precision when decoding large values.

### AccountNumber

`scalar AccountNumber`

A Psibase account identifier in a public key query.

**Returns**  Use the canonical account name, for example alice, to identify the account that registered a key.

### KeyRecord

`type KeyRecord { account: AccountNumber! key: String! registered: Int! revoked: Int }`

Public signing-key history returned by the Git directory.

**Returns**  account endorsed key at block registered. revoked is the revocation block or null. The record cannot establish when a particular commit was signed.

## Schema versions

The paired JSON reference is in `docs/api-reference.json`. Each entry is associated with a specific schema digest. Edit the descriptions alongside any API change, then rebuild and verify the release.
