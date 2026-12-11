import { useMemo, type ReactNode } from 'react';

import { formatMessage, type FormatNode, type NamedMember, type Style } from '../../utils/messageFormat';

interface MessageTextProps {
  text: string;
  /** The members the message names, whose names show as mentions. */
  named?: readonly NamedMember[];
  /** Opens a member the message names; without it a mention shows highlighted only. */
  onMention?: (deviceId: string) => void;
}

const STYLE: Record<Style, string> = {
  bold: 'font-semibold',
  italic: 'italic',
  strike: 'line-through',
  code: 'rounded-small bg-raised px-1 font-mono text-[0.9em]',
};

const LINK = 'break-all text-accent-fg underline underline-offset-2 hover:no-underline';
const MENTION = 'rounded-small bg-accent/15 px-0.5 font-medium text-accent-fg';

const nodeView = (node: FormatNode, key: number, onMention?: (deviceId: string) => void): ReactNode => {
  switch (node.kind) {
    case 'text':
      return node.text;
    case 'link':
      return <a key={key} href={node.href} target="_blank" rel="noopener noreferrer" className={LINK}>{node.text}</a>;
    case 'mention':
      return onMention ? (
        <button
          key={key} type="button" className={`${MENTION} hover:underline`}
          onClick={(event) => {
            event.stopPropagation();
            onMention(node.deviceId);
          }}
        >
          {node.text}
        </button>
      ) : <span key={key} className={MENTION}>{node.text}</span>;
    case 'style': {
      const Tag = node.style === 'code' ? 'code' : 'span';
      return <Tag key={key} className={STYLE[node.style]}>{nodesView(node.children, onMention)}</Tag>;
    }
  }
};

const nodesView = (nodes: readonly FormatNode[], onMention?: (deviceId: string) => void): ReactNode[] =>
  // The nodes of one text never move, so their place names them.
  nodes.map((node, index) => nodeView(node, index, onMention));

/**
 * A message's text as written, line breaks kept: bold, italic, strike and code, its addresses, emails and phone
 * numbers as links, and the members it names as mentions.
 */
export const MessageText = ({ text, named = [], onMention }: MessageTextProps) => {
  const nodes = useMemo(() => formatMessage(text, named), [text, named]);
  return nodesView(nodes, onMention);
};
