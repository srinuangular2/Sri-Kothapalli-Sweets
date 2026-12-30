import React from 'react';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '../lib/format.ts';

export const WhatsAppFab: React.FC<{ whatsappNumber: string }> = ({
  whatsappNumber,
}) => {
  return (
    <a
      href={buildWhatsAppUrl(whatsappNumber)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Order bulk or custom sweets on WhatsApp"
      className="fixed right-4 bottom-20 md:bottom-6 z-40 inline-flex items-center gap-2 rounded-full bg-[#15803D] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#15803D]/25 hover:bg-[#166534] active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
    >
      <MessageCircle className="h-4.5 w-4.5" />
      <span className="hidden sm:inline">Order on WhatsApp</span>
      <span className="sm:hidden">WhatsApp</span>
    </a>
  );
};
