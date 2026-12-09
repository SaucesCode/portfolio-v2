import type { Need } from '@/lib/inquiry/rules';

/**
 * The project form listens for this event. `opening` starts the message when the visitor has no
 * draft; `need` answers the first question when the draft has not answered it yet.
 */
export const INQUIRY_OPEN_EVENT = 'inquiry:open';

export type InquiryOpenDetail = { opening?: string; need?: Need };

export function openInquiry(opening?: string, need?: Need): void {
  window.dispatchEvent(new CustomEvent<InquiryOpenDetail>(INQUIRY_OPEN_EVENT, { detail: { opening, need } }));
}
