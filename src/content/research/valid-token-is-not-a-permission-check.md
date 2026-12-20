---
title: A valid token is not a permission check
description: Why an MCP server that only checks whether a token is valid can still hand one customer's data to another, and three tests to run on your own server.
date: 2026-12-19
tags: [MCP, authorization]
---

An MCP server that checks whether an access token is valid has answered one question: is this a real token from our authorization server? That leaves two more questions open. Was the token meant for this server? And may this caller touch this particular record?

Most authorization bugs we look for in MCP servers sit in those two gaps. The token is real, the signature checks out, the scopes look right, and the server still returns another company's data. In an agent the gap is easier to reach, because the model chooses the tool arguments, and the model reads text that anyone can write.

## Three questions every request has to answer

1. **Was this token issued for me?** The [MCP authorization specification](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) requires servers to check that a token was issued specifically for them as the intended audience, following [RFC 8707](https://www.rfc-editor.org/rfc/rfc8707.html). Clients must name the server they want the token for, with its canonical URI in the `resource` parameter.
2. **Does the token allow this kind of action?** That is what scopes answer. A token with `customers:read` may read customers. If it lacks the scope an operation needs, the server should answer `403` with `error="insufficient_scope"` and the scopes required.
3. **May this caller act on this object?** A scope says nothing about which customer, file, project or tenant. Only the server's own logic can answer that, on every call, for every object.

The specification and the [MCP security best practices](https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices) cover the first two closely. The third is ordinary access control, which is why it gets missed: OAuth is in place, so the server feels protected. The best practices name the mistake directly in their list of common errors: treating claimed scopes in a token as sufficient without server-side authorization logic.

<figure tabindex="0">
<svg viewBox="0 0 760 380" role="img" aria-label="A request passes three checks, and the token alone settles only the first two" font-family="Space Grotesk, system-ui, sans-serif" font-size="13">
<defs>
<marker id="az-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#8A94A3"/></marker>
<marker id="az-bad" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#FF5A4E"/></marker>
</defs>
<text x="24" y="28" font-size="15" font-weight="600" fill="#E6EDF3">A request passes three checks; the token settles only two</text>
<text x="24" y="48" font-size="11.5" fill="#8A94A3">tools/call get_customer {"customer_id": "ORB-C-0001"} from a rep at Brightside</text>
<rect x="24" y="96" width="112" height="96" rx="8" fill="none" stroke="#2A3340" stroke-width="1.25"/>
<text x="80" y="138" text-anchor="middle" font-weight="600" fill="#E6EDF3">Request</text>
<text x="80" y="156" text-anchor="middle" font-size="11.5" fill="#8A94A3">token + arguments</text>
<rect x="172" y="80" width="160" height="128" rx="8" fill="none" stroke="#2A3340" stroke-width="1.25"/>
<text x="252" y="112" text-anchor="middle" font-size="11.5" fill="#8A94A3">1  Audience</text>
<text x="252" y="138" text-anchor="middle" font-weight="600" fill="#E6EDF3">Issued for</text>
<text x="252" y="156" text-anchor="middle" font-weight="600" fill="#E6EDF3">this server?</text>
<text x="252" y="186" text-anchor="middle" font-size="11.5" fill="#8A94A3">Answered by the token</text>
<rect x="368" y="80" width="160" height="128" rx="8" fill="none" stroke="#2A3340" stroke-width="1.25"/>
<text x="448" y="112" text-anchor="middle" font-size="11.5" fill="#8A94A3">2  Scope</text>
<text x="448" y="138" text-anchor="middle" font-weight="600" fill="#E6EDF3">Allowed to read</text>
<text x="448" y="156" text-anchor="middle" font-weight="600" fill="#E6EDF3">customers?</text>
<text x="448" y="186" text-anchor="middle" font-size="11.5" fill="#8A94A3">Answered by the token</text>
<rect x="564" y="80" width="172" height="128" rx="8" fill="none" stroke="#FF5A4E" stroke-width="1.25" stroke-dasharray="4 4"/>
<text x="650" y="112" text-anchor="middle" font-size="11.5" fill="#8A94A3">3  Object</text>
<text x="650" y="138" text-anchor="middle" font-weight="600" fill="#E6EDF3">Is ORB-C-0001</text>
<text x="650" y="156" text-anchor="middle" font-weight="600" fill="#E6EDF3">a Brightside record?</text>
<text x="650" y="186" text-anchor="middle" font-size="11.5" fill="#FF5A4E">Only the server can answer</text>
<g fill="none" stroke="#8A94A3" stroke-width="1.25">
<path d="M136 144H170" marker-end="url(#az-arrow)"/>
<path d="M332 144H366" marker-end="url(#az-arrow)"/>
<path d="M528 144H562" marker-end="url(#az-arrow)"/>
</g>
<path d="M650 208V258" fill="none" stroke="#FF5A4E" stroke-width="2" marker-end="url(#az-bad)"/>
<rect x="472" y="262" width="264" height="64" rx="8" fill="none" stroke="#FF5A4E" stroke-width="1.25"/>
<text x="604" y="290" text-anchor="middle" font-weight="600" fill="#E6EDF3">Skipped: Orbit's record comes back</text>
<text x="604" y="308" text-anchor="middle" font-size="11.5" fill="#8A94A3">valid token, right scope, wrong company</text>
<rect x="24" y="262" width="420" height="64" rx="8" fill="none" stroke="#2A3340" stroke-width="1.25"/>
<text x="234" y="290" text-anchor="middle" font-weight="600" fill="#E6EDF3">Done right: same "not found" as a missing record</text>
<text x="234" y="308" text-anchor="middle" font-size="11.5" fill="#8A94A3">tenant taken from the validated token, never from arguments</text>
<text x="24" y="360" font-size="11.5" fill="#8A94A3">Checks 1 and 2 are OAuth's job. Check 3 is the server's, on every call, for every object.</text>
</svg>
</figure>

## Check 1: the audience

A token issued for one service is a key cut for one lock. If an MCP server accepts any token its authorization server signed, then a token a user granted to a low-risk tool, a test client or another MCP server will also open this one.

The specification closes this from both ends. Clients must send the `resource` parameter in both the authorization request and the token request, whether or not the authorization server supports it. Servers must only accept tokens that are valid for their own resources and must reject the rest with a `401`.

## Token passthrough

The same rule forbids a shortcut that looks harmless: taking the token the client sent and forwarding it to a downstream API. The specification says MCP servers must not accept or transit any other tokens, and the best practices call token passthrough an anti-pattern for three reasons:

- **Controls get skipped.** Rate limits, validation and monitoring tied to the MCP server's identity no longer apply.
- **The audit trail breaks.** Downstream logs show the user's token, not the MCP server, so nobody can tell which client made the call.
- **The server becomes a proxy.** Anyone holding a stolen token can use the MCP server to pull data out of the systems behind it.

If the server needs to call another API, it should use a token issued to the server for that API.

## Check 2: scopes

Scopes are coarse on purpose. The best practices recommend starting with a small set and asking for more only when a privileged operation is first attempted, through a targeted `insufficient_scope` challenge. They list the usual mistakes: publishing every possible scope in `scopes_supported`, wildcard scopes like `*` or `full-access`, and bundling unrelated privileges to avoid future prompts.

Good scopes limit the damage a stolen token can do. They still cannot say which records a caller owns.

## Check 3: the object

Here is the failure in its simplest form, from the deliberately vulnerable help desk we built as a test lab. Two shipping companies, Brightside and Orbit, share one support platform. A Brightside rep's agent calls:

```json
{
  "name": "get_customer",
  "arguments": {"customer_id": "ORB-C-0001"}
}
```

The token is valid and issued for this server. It carries the scope to read customers. The server looks the record up by ID and returns it, without checking that the customer belongs to Brightside. Three sibling tools in the same server did check, so the gap was in one tool. Customer IDs were sequential and nothing limited the request rate, so all 50 of Orbit's test records came back in seconds.

[OWASP calls this Broken Object Level Authorization](https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/), the first item on its API Security Top 10. MCP does not change the bug. It changes who supplies the ID. In an agent, the model fills in tool arguments, and the model reads tickets, emails, documents and web pages that anyone can write. A rep does not have to type another company's ID; text in a ticket can steer the model into doing it. Every tool argument deserves the suspicion you would give a field in a public form.

This is not only a lab problem. Asana [released an MCP server on May 1, 2025](https://www.upguard.com/blog/asana-discloses-data-exposure-bug-in-mcp-server), found a bug on June 4 that could expose one organization's data to MCP users in other organizations, and took the server offline from June 5 to June 17. Asana described it as a bug, not an attack, and as far as we know has not published a technical root cause, so we will not guess at one. The outcome, data crossing between customers through an MCP server, is the one check 3 exists to prevent.

## Three tests for your own server

**1. Send it a token meant for something else.** Get a valid token from your own authorization server, issued for a different resource, and call your MCP server with it. Expect a `401`. Then read the code that calls downstream APIs: if the incoming `Authorization` header appears there, you have token passthrough.

**2. Call every tool with too little scope.** For each tool, use a token that lacks the scope the tool should need. Expect a `403` with `error="insufficient_scope"` and the required scopes in the `WWW-Authenticate` header, not a quiet success. While you are there, read your `scopes_supported` list and look for wildcards and catch-all scopes.

**3. Swap tenants on every ID.** Create two test accounts in two different tenants. For every tool that takes an identifier (a customer, file path, project, ticket, workspace or tenant field), call it as tenant A with tenant B's identifier. Expect the same "not found" you get for an ID that does not exist, so the response does not confirm the record exists. Take the tenant from the validated token, never from a tool argument. Then turn each check into an automated test that runs on every change; OWASP's own advice is to write tests for authorization and not deploy changes that make them fail.

## What Breakglass tests

Authorization is part of every MCP server assessment we run.

- **If you publish an MCP server,** we test audience validation, token passthrough, scope enforcement and a two-tenant swap on every tool that takes an identifier, including IDs that arrive through the model rather than from a person.
- **If your agents call MCP servers,** we test whether content the agent reads can steer it into calling tools with identifiers the user never chose, and what that reaches.

Every confirmed finding ships with a regression test, so the next release does not quietly reopen it. We are taking two or three [design-partner pilots](/pilots/) this winter; if you are shipping an agent or an MCP server, [get in touch](/contact/).

## Sources

- [Authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization), Model Context Protocol specification, version 2026-07-28
- [Security Best Practices](https://modelcontextprotocol.io/specification/2026-07-28/basic/security_best_practices), Model Context Protocol
- [RFC 8707: Resource Indicators for OAuth 2.0](https://www.rfc-editor.org/rfc/rfc8707.html), IETF
- [API1:2023 Broken Object Level Authorization](https://api-security.owasp.org/editions/2023/en/0xa1-broken-object-level-authorization/), OWASP API Security Top 10
- [Asana Discloses Data Exposure Bug in MCP Server](https://www.upguard.com/blog/asana-discloses-data-exposure-bug-in-mcp-server), UpGuard
- [Asana MCP server back online after plugging a data-leak hole](https://www.theregister.com/2025/06/18/asana_mcp_server_bug/), The Register, June 18, 2025
