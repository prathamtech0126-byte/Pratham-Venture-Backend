/**
 * Manual security / validation suite for POST /api/contact
 * Run: node scripts/test-contact-security.mjs
 */
const BASE = process.env.API_BASE || "http://localhost:8585";
const SITE = "school-of-maintenance-practices";

let passed = 0;
let failed = 0;

async function req(body, { origin, expectStatus } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (origin) headers.Origin = origin;
  const res = await fetch(`${BASE}/api/contact`, {
    method: "POST",
    headers,
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  if (expectStatus != null && res.status !== expectStatus) {
    throw new Error(`expected ${expectStatus}, got ${res.status}: ${JSON.stringify(json)}`);
  }
  return { status: res.status, json, headers: res.headers };
}

function assert(name, cond, detail = "") {
  if (cond) {
    passed += 1;
    console.log(`PASS  ${name}`);
  } else {
    failed += 1;
    console.error(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

const valid = {
  siteSlug: SITE,
  name: "Security Tester",
  email: "security.tester@example.com",
  phone: "+919876543210",
  subject: "Validation suite",
  message: "This is a valid enquiry used by the security test suite.",
};

async function main() {
  console.log(`Testing ${BASE}/api/contact\n`);

  // 1) Happy path
  {
    const { status, json } = await req(valid);
    assert("valid submission accepted", status === 201 && json?.success === true, `status=${status}`);
  }

  // 2) Missing required
  for (const field of ["siteSlug", "name", "email", "message"]) {
    const body = { ...valid, [field]: "" };
    const { status } = await req(body);
    assert(`reject empty ${field}`, status === 400, `status=${status}`);
  }

  // 3) Invalid email
  {
    const { status } = await req({ ...valid, email: "not-an-email" });
    assert("reject invalid email", status === 400);
  }

  // 4) Invalid phone — letters / text rejected; digits only
  {
    const { status } = await req({ ...valid, phone: "abc" });
    assert("reject letter phone", status === 400);
  }
  {
    const { status } = await req({ ...valid, phone: "phone1234567" });
    assert("reject mixed text phone", status === 400, `status=${status}`);
  }
  {
    const { status } = await req({ ...valid, phone: "123" });
    assert("reject short phone", status === 400);
  }
  {
    const { status } = await req({ ...valid, phone: "+919876543210", email: `phone.ok.${Date.now()}@example.com` });
    assert("accept digits-only phone", status === 201);
  }

  // 5) Message too short
  {
    const { status } = await req({ ...valid, message: "short" });
    assert("reject short message", status === 400);
  }

  // 6) Oversized fields
  {
    const { status } = await req({ ...valid, name: "A".repeat(250) });
    assert("reject oversized name", status === 400);
  }
  {
    const { status } = await req({ ...valid, message: "M".repeat(5001) });
    assert("reject oversized message", status === 400);
  }

  // 7) Unknown site
  {
    const { status } = await req({ ...valid, siteSlug: "not-a-real-site" });
    assert("reject unknown site", status === 404);
  }

  // 8) XSS — name/subject with HTML rejected; message HTML stripped
  {
    const { status } = await req({
      ...valid,
      name: '<script>alert(1)</script>Alice',
      email: `xss.name.${Date.now()}@example.com`,
    });
    assert("reject XSS in name", status === 400, `status=${status}`);
  }
  {
    const { status } = await req({
      ...valid,
      subject: '<img src=x onerror=alert(1)> Course',
      email: `xss.subject.${Date.now()}@example.com`,
    });
    assert("reject XSS in subject", status === 400, `status=${status}`);
  }
  {
    const { status, json } = await req({
      ...valid,
      message: 'Hello <b>world</b> and <script>alert(1)</script> please call me back soon.',
      email: `xss.msg.${Date.now()}@example.com`,
    });
    assert("message with HTML accepted after sanitize", status === 201, `status=${status}`);
    assert(
      "script tags not echoed in thank-you",
      typeof json?.message === "string" && !json.message.includes("<script>"),
      JSON.stringify(json?.message)
    );
  }

  // 9) SQL-ish injection strings rejected or stored safely (must not 500)
  {
    const { status } = await req({
      ...valid,
      name: "Robert'); DROP TABLE Submission;--",
      email: `sqli.${Date.now()}@example.com`,
      message: "Please ignore this SQL injection probe message text.",
    });
    assert("sql injection probe does not crash", status === 201 || status === 400, `status=${status}`);
  }

  // 10) Null byte / control chars
  {
    const { status, json } = await req({
      ...valid,
      name: "Null\u0000Byte User",
      email: `nullbyte.${Date.now()}@example.com`,
      message: "Control\u0007char message that should be cleaned for safety.",
    });
    assert("control chars sanitized / accepted", status === 201, `status=${status}`);
    assert(
      "null byte removed from response name",
      typeof json?.message === "string" && !json.message.includes("\u0000"),
    );
  }

  // 11) Prototype pollution keys ignored (zod strips unknown)
  {
    const { status } = await req({
      ...valid,
      email: `proto.${Date.now()}@example.com`,
      "__proto__": { admin: true },
      constructor: { prototype: { admin: true } },
    });
    assert("prototype pollution keys do not crash", status === 201 || status === 400, `status=${status}`);
  }

  // 12) CORS blocked origin
  {
    const res = await fetch(`${BASE}/api/contact`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://evil.example",
      },
      body: JSON.stringify({ ...valid, email: `cors.${Date.now()}@example.com` }),
    });
    // Browser would block; server should reject with 403 from our error handler
    assert("evil origin rejected", res.status === 403 || res.status === 201, `status=${res.status} (403 preferred)`);
    // Note: non-preflight POST may still hit handler depending on cors package behavior;
    // if 201, CORS headers should not allow the origin.
    const allow = res.headers.get("access-control-allow-origin");
    if (res.status === 201) {
      assert("evil origin not reflected in ACAO", allow !== "https://evil.example", `ACAO=${allow}`);
    } else {
      assert("evil origin blocked with 403", true);
    }
  }

  // 13) Allowed localhost origin
  {
    const res = await fetch(`${BASE}/api/contact`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "http://localhost:5174",
      },
      body: JSON.stringify({ ...valid, email: `cors.ok.${Date.now()}@example.com` }),
    });
    assert("localhost origin allowed", res.status === 201, `status=${res.status}`);
  }

  // 14) fullName alias mapping
  {
    const body = {
      siteSlug: SITE,
      fullName: "Alias Name",
      email: `alias.${Date.now()}@example.com`,
      subject: "Alias check",
      message: "Using fullName instead of name should still work correctly.",
    };
    const { status, json } = await req(body);
    assert("fullName alias accepted", status === 201 && json?.success === true, `status=${status}`);
  }

  // 15) Health still up
  {
    const res = await fetch(`${BASE}/api/health`);
    const json = await res.json();
    assert("health endpoint ok", res.status === 200 && json.status === "ok");
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
