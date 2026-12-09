import { needs, parseInquiry, timelines, type Field, type Inquiry } from './rules';

/** The subject and the lines that describe an inquiry, shared by the sent email and the mail-app version. */
function describe(inquiry: Inquiry): { subject: string; lines: string[] } {
  const need = needs.find((item) => item.id === inquiry.need)?.label ?? inquiry.need;
  const when = timelines.find((item) => item.id === inquiry.timeline)?.label ?? 'Not given';
  return {
    subject: `Project inquiry: ${need} from ${inquiry.name}`,
    lines: [`Need: ${need}`, `When: ${when}`, `From: ${inquiry.name} <${inquiry.email}>`, '', inquiry.message],
  };
}

/** The email James receives. Plain text only, so nothing the visitor types can become markup. */
export function composeInquiryEmail(inquiry: Inquiry): { subject: string; text: string } {
  const { subject, lines } = describe(inquiry);
  return { subject, text: [...lines, '', `Reply to this email to answer ${inquiry.name} (${inquiry.email}).`].join('\n') };
}

/**
 * The same inquiry as a link that opens the visitor's own email app, for when the site cannot send.
 * A draft that is not complete yet still carries whatever message was typed.
 */
export function inquiryMailto(to: string, draft: Record<Field, string>): string {
  const link = (subject: string, body: string) => `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const parsed = parseInquiry(draft);
  if (!parsed.ok) return link('Project inquiry', draft.message.trim());
  const { subject, lines } = describe(parsed.inquiry);
  return link(subject, lines.join('\n'));
}
