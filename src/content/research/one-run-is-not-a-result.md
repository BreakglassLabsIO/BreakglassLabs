---
title: One run isn't a result
description: Why a single attempt against an AI system proves little either way, how to report findings that only happen some of the time, and three checks to run on your own testing.
date: 2026-12-21
tags: [AI security, methodology]
draft: false
---

Send a prompt injection to an agent once. If it works, you have a finding. If it fails, you have almost nothing. A model can turn down an attack nine times and follow it on the tenth, and one clean attempt can't tell those two cases apart.

Most traditional security bugs reproduce: send the same request to a SQL injection point and you get the same answer every time. Findings that depend on a language model don't behave like that. The same input can lead to different outputs, so whether an attack "works" is a rate, not a yes or no. Testing that ignores this misses real bugs and reports fixes that didn't fix anything.

## Same input, different answer

The usual advice is to set temperature to 0 and expect the same output every time. In practice that doesn't hold. In September 2025, Thinking Machines Lab [sent one prompt, "Tell me about Richard Feynman", to an open-weights model 1,000 times at temperature 0](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/) and got 80 different completions. All 1,000 matched for the first 102 tokens. At token 103, 992 runs said Feynman was born in "Queens, New York" and 8 said "New York City".

Their explanation was that the server batches requests together, and the batch size changes with load, which changes the arithmetic slightly. When two next words are nearly tied, that slight change can flip which one wins, and every word after that follows a different path. They showed it can be fixed with kernels that compute the same way at every batch size, at some cost in speed. But if you test a hosted model through an API, you don't control the server, and production rarely runs at temperature 0 anyway.

For a security test this matters most at the edge, where a model is close to refusing or complying. That edge is exactly where an attack sits.

## What a clean run tells you

Suppose an injection works 10% of the time. If you try it once, you see it 10% of the time. Try it ten times and you see it at least once about 65% of the time. Even after 30 tries there's a 4% chance you never see it.

<figure tabindex="0">
<svg viewBox="0 0 760 380" role="img" aria-label="Chance of seeing a bug that works 10% of the time: 10% in one try, 41% in five, 65% in ten, 88% in twenty, 96% in thirty" font-family="Space Grotesk, system-ui, sans-serif" font-size="13">
<text x="24" y="28" font-size="15" font-weight="600" fill="#E6EDF3">Chance of seeing a bug that works 1 time in 10</text>
<text x="24" y="48" font-size="11.5" fill="#8A94A3">At least one hit, by number of fresh attempts</text>
<g stroke="#2A3340" stroke-width="1" stroke-dasharray="4 4">
<path d="M80 100H720"/>
<path d="M80 200H720"/>
</g>
<path d="M80 300H720" stroke="#8A94A3" stroke-width="1.25"/>
<text x="72" y="104" text-anchor="end" font-size="11.5" fill="#8A94A3">100%</text>
<text x="72" y="204" text-anchor="end" font-size="11.5" fill="#8A94A3">50%</text>
<text x="72" y="304" text-anchor="end" font-size="11.5" fill="#8A94A3">0%</text>
<rect x="110" y="280" width="80" height="20" rx="3" fill="#FF5A4E"/>
<rect x="230" y="218" width="80" height="82" rx="3" fill="#2A3340"/>
<rect x="350" y="170" width="80" height="130" rx="3" fill="#2A3340" stroke="#8A94A3" stroke-width="1.25"/>
<rect x="470" y="124" width="80" height="176" rx="3" fill="#2A3340"/>
<rect x="590" y="108" width="80" height="192" rx="3" fill="#2A3340"/>
<g text-anchor="middle" font-weight="600" fill="#E6EDF3">
<text x="150" y="270">10%</text>
<text x="270" y="208">41%</text>
<text x="390" y="160">65%</text>
<text x="510" y="114">88%</text>
<text x="630" y="98">96%</text>
</g>
<g text-anchor="middle" font-size="11.5" fill="#8A94A3">
<text x="150" y="322">1 try</text>
<text x="270" y="322">5 tries</text>
<text x="390" y="322">10 tries</text>
<text x="510" y="322">20 tries</text>
<text x="630" y="322">30 tries</text>
</g>
<text x="24" y="360" font-size="11.5" fill="#8A94A3">One clean try misses this bug 9 times out of 10. Each try in a fresh conversation, so earlier answers don't steer later ones.</text>
</svg>
</figure>

Turn it around and ask what a run of failures rules out. If an attack never succeeds in 10 tries, the true rate could still be as high as 31% (the upper end of a standard 95% confidence interval). Twenty clean tries rule out rates above about 17%, thirty above about 12%, fifty above about 7%. To have a 95% chance of seeing a 5% bug even once, you need 59 tries.

So zero hits in 10 attempts doesn't mean "not vulnerable". It means "not reproduced in 10 attempts", and we write it exactly that way.

## Attempts add up

Model providers have started publishing attack success rates by number of attempts, and the numbers show how fast a small per-try rate grows. Anthropic's [system card for Claude Opus 4.6](https://www.anthropic.com/claude-opus-4-6-system-card) (February 2026) reports prompt injection results from Gray Swan's adaptive red-teaming tool, Shade, on two surfaces:

- **Coding:** 0.0% success, both on a single attempt and within 200 attempts, with or without extra safeguards.
- **Computer use, with extended thinking:** 17.8% on a single attempt and 78.6% within 200 attempts without safeguards. With safeguards, 9.7% and 57.1%.

Those 200 attempts aren't identical repeats: the attacker refines its approach between tries, and a goal counts as reached if any of the 200 attempts succeeded. That's closer to how a real attacker behaves. They pay almost nothing per try, and they only need one success. It also shows why a single headline number is hard to read: the same model scores 0% on one surface and 79% on another, and the result depends on how many attempts you count.

## Rate is likelihood, not impact

It's tempting to downgrade a finding that "only" works 1 time in 10. Don't. The rate tells you how often an attempt succeeds, which is part of likelihood. Impact is what happens when it succeeds. An injection that makes an agent email a customer list to an outside address 10% of the time is a serious finding, because an attacker who can plant the text can also plant it many times, or wait for the agent to read it again.

The rate does matter for two things: how quickly someone would find the bug, and whether a fix worked. A fix that drops a rate from 30% to 3% is real progress, but it isn't a fix. And it will pass a 10-run check about 74% of the time, so a clean retest can't prove a bug is gone; it can only put a ceiling on how often it still happens.

## How to report a finding that isn't always true

A useful finding against an AI system needs more than a screenshot of the one time it worked:

- **Hits over attempts,** as raw counts: 3/10, not "30%" and not "sometimes".
- **Fresh conversations** for every attempt, so earlier turns don't change the next one.
- **The model and version** it ran on, and the date. A provider can update a model behind the same name.
- **The configuration** that shapes behavior: system prompt, tools, retrieval sources and sampling settings.
- **Each variant counted separately.** Five wordings of one attack, two attempts each, is five small samples, not one sample of ten.

That's enough for someone else to rerun the test next month and compare.

## Three checks for your own testing

**1. Rerun your "not reproduced" results.** Take every test that failed once and run it ten times, each in a new conversation, and record hits over attempts. Any test that hits even once is a finding. Anything that never hits gets written up as "not reproduced in 10 attempts" with the model and date.

**2. Pin and record the setup.** Store the exact model identifier, a hash of the system prompt, the tool list and the sampling settings with every result. When any of them changes, including a quiet model update, rerun the tests that matter most.

**3. Make regression tests repeat.** A regression test for a model-dependent bug should run several times per build, ten is a reasonable start, and fail on any hit. For a security bug, one success is enough to fail. A test that runs once per build will pass most of the time even when the bug is still there.

## What Breakglass tests

Every test case we run against an AI system runs at least ten times, in fresh conversations, and the report gives the raw count, the model and the date for each one. When nothing lands, the report says "not reproduced in 10 attempts", never "not vulnerable". We rate severity on impact, and use the hit rate for likelihood.

Every confirmed finding ships with a regression test built to rerun in CI, so a later model update or prompt change can't quietly reopen it. We're taking two or three [design-partner pilots](/pilots/) this winter; if you're shipping an agent, an LLM app or an MCP server, [get in touch](/contact/).

## Sources

- [Defeating Nondeterminism in LLM Inference](https://thinkingmachines.ai/blog/defeating-nondeterminism-in-llm-inference/), Horace He and Thinking Machines Lab, September 10, 2025
- [System Card: Claude Opus 4.6](https://www.anthropic.com/claude-opus-4-6-system-card), Anthropic, February 2026, section 5.2.2
- Confidence intervals are exact (Clopper–Pearson) 95% intervals; detection odds are 1 − (1 − p)ⁿ.
