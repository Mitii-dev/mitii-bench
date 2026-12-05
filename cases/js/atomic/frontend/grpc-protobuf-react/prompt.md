# Protocol Buffer Message Inspector

Build a Protocol Buffer (proto3) message inspector in `src/App.jsx`.

## Objective

Allow users to inspect a proto3 message schema, encode a JSON payload into Protocol Buffer binary data, and decode supplied Protocol Buffer data back into JSON.

## Supported schema

Support one `message` declaration containing singular fields with these scalar types:

- Varint wire type (0): `int32`, `int64`, `uint32`, `uint64`, `sint32`, `sint64`, `bool`
- 64-bit wire type (1): `fixed64`, `sfixed64`, `double`
- Length-delimited wire type (2): `string`, `bytes`
- 32-bit wire type (5): `fixed32`, `sfixed32`, `float`

Accept standard declarations such as:

`message User { int32 id = 1; string name = 2; bool active = 3; }`

Ignore `syntax = "proto3";` and `//` line comments. Field names must be unique and field numbers must be unique integers from 1 through 536870911, excluding the reserved range 19000–19999.

Nested messages, enums, maps, services, repeated fields, and field options are not required.

## Schema inspection

- Parse the message name and its fields.
- Display each field's name, scalar type, field number, and wire type.
- Display the wire type name and numeric value:
  - `0` — Varint
  - `1` — 64-bit
  - `2` — Length-delimited
  - `5` — 32-bit
- Display a useful schema error for invalid declarations, duplicate names or numbers, unsupported types, and invalid field numbers.

## Encoding

- Accept a JSON object whose keys correspond to schema field names.
- Encode supplied fields using their field number and protobuf wire type.
- Omit fields that are not supplied.
- Encode strings as UTF-8 and bytes as base64 strings.
- Encode `int64`, `uint64`, `sint64`, `fixed64`, and `sfixed64` using decimal strings to avoid JavaScript number precision loss.
- Encode `int32`, `uint32`, `sint32`, `bool`, `float`, `double`, `fixed32`, and `sfixed32` using appropriate JSON values.
- Reject unknown JSON fields, invalid values, and values outside the supported numeric ranges.
- Show the encoded bytes as both hexadecimal and base64.

## Decoding

- Accept base64-encoded protobuf bytes.
- Decode fields using the active schema's field numbers and wire types.
- Return a JSON object with the original field names.
- Return 64-bit integer values as decimal strings and bytes values as base64 strings.
- Skip unknown fields when their wire type is valid and supported by protobuf wire encoding.
- Show a clear error for malformed base64, truncated data, invalid tags, unsupported wire types, or a known field with an incompatible wire type.

## Interaction

- Parse the schema when the user selects **Inspect schema**.
- Encode the JSON payload when the user selects **Encode payload**.
- Decode the base64 input when the user selects **Decode payload**.
- Encoding and decoding must use the currently inspected schema.
- Show operation errors in the interface without crashing the application.
- Keep the UI deterministic and entirely client-side.

## Required test IDs

- `protobuf-message-inspector`
- `schema-input`
- `inspect-schema`
- `field-wire-types`
- `schema-error`
- `payload-input`
- `encode-payload`
- `encoded-output`
- `encoded-hex`
- `encoded-base64`
- `decode-input`
- `decode-payload`
- `decoded-output`
- `operation-error`

Implement the complete feature in `src/App.jsx`. Do not add a separate CSS file.
