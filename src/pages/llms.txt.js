// /llms.txt (https://llmstxt.org): a plain-text summary of the site for AI assistants
// and the tools behind them. Generated at build time from site.config.mjs, the services
// data and the research collection, so it never drifts from the pages it describes.
// Keep every line here true and checkable on the site itself.
import { getCollection } from 'astro:content';
import { SITE, bookingHref } from '../../site.config.mjs';
import { services } from '../data/services';

export async function GET({ site }) {
  const url = (path) => new URL(path, site).href;
  const posts = (await getCollection('research', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
  );
  const booking = bookingHref.startsWith('http') ? bookingHref : url(bookingHref);

  const lines = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    `${SITE.legalName} is an independent security consultancy based in the ${SITE.location}. It specializes in offensive security testing of AI agents, LLM applications and Model Context Protocol (MCP) servers, and also runs SOC 2 and ISO 27001 application pentests that include the AI features in a product.`,
    '',
    '- Clients work directly with the principal consultant who does the testing: an offensive security practitioner (CISSP, MSc Cyber Security) who has tested web applications at KPMG and held security roles at NetSPI, Nike and EY.',
    '- Every finding is scored in CVSS 4.0, explained as an attack chain and mapped to the OWASP lists and MITRE ATLAS.',
    '- Engagements end with a readout, one retest of fixed findings, an attestation letter once fixes are verified and, for AI assessments, a regression test suite the client can run in CI.',
    '- Testing starts only after a signed agreement and written authorization.',
    '',
    '## Services',
    '',
    ...services.map(
      (s) => `- [${s.name}](${url(`/services/${s.slug}/`)}): ${s.short} (Best for: ${s.bestFor}. ${s.lengthLabel}: ${s.length}.)`,
    ),
    '',
    '## How we work',
    '',
    `- [Approach](${url('/approach/')}): how an engagement runs, from scoping call to retest`,
    `- [Design-partner pilots](${url('/pilots/')}): pilot engagements for ${SITE.pilotSeason}`,
    `- [About](${url('/about/')}): background of the consultant and the principles behind the work`,
    `- [Security and vulnerability disclosure](${url('/security/')}): how to report a vulnerability in our own systems`,
    '',
  ];

  if (posts.length) {
    lines.push(
      '## Research',
      '',
      ...posts.map((p) => `- [${p.data.title}](${url(`/research/${p.id}/`)}): ${p.data.description}`),
      '',
    );
  }

  lines.push(
    '## Contact',
    '',
    `- Email: ${SITE.email}`,
    `- Book a 30-minute scoping call: ${booking}`,
    `- [Contact page](${url('/contact/')})`,
    ...(SITE.linkedin ? [`- LinkedIn: ${SITE.linkedin}`] : []),
    '',
  );

  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
