import { useMemo } from 'react';

import { linkify } from '../../utils/linkify';

/** A message's text as written, line breaks kept, with its addresses, emails and phone numbers as links. */
export const MessageText = ({ text }: { text: string }) => {
  const parts = useMemo(() => linkify(text), [text]);
  return parts.map((part, index) =>
    part.kind === 'text' ? part.text : (
      <a
        // The parts of one text never move, so their place names them.
        key={index} href={part.href} target="_blank" rel="noopener noreferrer"
        className="break-all text-accent-fg underline underline-offset-2 hover:no-underline"
      >
        {part.text}
      </a>
    ));
};
