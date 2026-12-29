import assert from "node:assert/strict";
import crypto from "node:crypto";
import test from "node:test";
import { signToken, verifyToken } from "./tokens";

function signRaw(payload: unknown, secret: string): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(`${header}.${body}`).digest("base64url");
  return `${header}.${body}.${signature}`;
}

test("signs and verifies access tokens", () => {
  const token = signToken(
    {
      sub: "user-1",
      name: "Ada Lovelace",
      email: "ada@example.com",
      role: "owner",
      type: "user"
    },
    "secret",
    60
  );
  const principal = verifyToken(token, "secret");

  assert.equal(principal?.sub, "user-1");
  assert.equal(principal?.email, "ada@example.com");
  assert.equal(principal?.role, "owner");
});

test("rejects tampered tokens", () => {
  const token = signToken(
    {
      sub: "user-1",
      name: "Ada Lovelace",
      role: "owner",
      type: "user"
    },
    "secret",
    60
  );
  const [header, payload, signature] = token.split(".");
  const tampered = `${header}.${Buffer.from(JSON.stringify({ sub: "attacker" })).toString("base64url")}.${signature}`;

  assert.equal(verifyToken(tampered, "secret"), null);
  assert.equal(verifyToken(token, "wrong-secret"), null);
});

test("rejects expired tokens", () => {
  const token = signToken(
    {
      sub: "user-1",
      name: "Ada Lovelace",
      role: "owner",
      type: "user",
      exp: Math.floor(Date.now() / 1000) - 1
    },
    "secret",
    60
  );

  assert.equal(verifyToken(token, "secret"), null);
});

test("rejects signed tokens without a numeric expiry", () => {
  const base = {
    sub: "user-1",
    name: "Ada Lovelace",
    role: "owner",
    type: "user",
    iat: Math.floor(Date.now() / 1000)
  };

  assert.equal(verifyToken(signRaw(base, "secret"), "secret"), null);
  assert.equal(verifyToken(signRaw({ ...base, exp: "9999999999" }, "secret"), "secret"), null);
  assert.equal(verifyToken(signRaw({ ...base, exp: null }, "secret"), "secret"), null);
});

test("rejects signed tokens whose payload is not an object", () => {
  assert.equal(verifyToken(signRaw(["not", "an", "object"], "secret"), "secret"), null);
  assert.equal(verifyToken(signRaw("string-payload", "secret"), "secret"), null);
  assert.equal(verifyToken(signRaw(null, "secret"), "secret"), null);
});
