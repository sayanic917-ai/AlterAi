import { jsPDF } from 'jspdf';
import type { ChatMessage, Conversation, MemoryEntry, PaymentRecord, UserProfile } from '../types';
import { formatBytes } from '../types';

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerFileDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportAllDataAsCsv(params: {
  profile: UserProfile;
  memories: MemoryEntry[];
  conversations: Conversation[];
  messagesByConv: Record<string, ChatMessage[]>;
}) {
  const { profile, memories, conversations, messagesByConv } = params;
  const rows: string[] = [
    ['RecordType', 'ID', 'CategoryOrConversation', 'AuthorOrSource', 'Timestamp', 'ByteSize', 'Content'].join(','),
  ];

  for (const mem of memories) {
    rows.push(
      [
        'Memory',
        mem.id,
        mem.tag,
        mem.source,
        mem.createdAtIso,
        mem.byteSize,
        mem.content,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const conv of conversations) {
    const msgs = messagesByConv[conv.id] || [];
    for (const msg of msgs) {
      rows.push(
        [
          'ConversationMessage',
          msg.id,
          conv.title,
          msg.role,
          msg.createdAtIso,
          msg.byteSize,
          msg.text,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }

  const csvContent = '\uFEFF' + rows.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const safeName = (profile.displayName || 'alterai').toLowerCase().replace(/[^a-z0-9]+/g, '_');
  triggerFileDownload(blob, `alterai_export_${safeName}_${Date.now()}.csv`);
}

export function exportAllDataAsPdf(params: {
  profile: UserProfile;
  memories: MemoryEntry[];
  conversations: Conversation[];
  messagesByConv: Record<string, ChatMessage[]>;
}) {
  const { profile, memories, conversations, messagesByConv } = params;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 52;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('AlterAi — Personal Memory & Conversation Export', margin, y);
  y += 22;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(`Account: ${profile.displayName} (${profile.email})`, margin, y);
  y += 14;
  doc.text(
    `Exported: ${new Date().toISOString()}  |  Memory Used: ${formatBytes(profile.memoryBytesUsed)} / 10.00 MB`,
    margin,
    y
  );
  y += 24;

  // Section 1: Memory Bank
  doc.setTextColor(20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`1. Memory Bank (${memories.length} entries)`, margin, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  if (memories.length === 0) {
    doc.text('No saved memories yet.', margin, y);
    y += 18;
  } else {
    for (const mem of memories) {
      const header = `[${mem.source}] ${mem.tag} · ${formatBytes(mem.byteSize)} · ${mem.createdAtIso.slice(0, 10)}`;
      const bodyLines = doc.splitTextToSize(mem.content, maxWidth);
      ensureSpace(16 + bodyLines.length * 13 + 10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60);
      doc.text(header, margin, y);
      y += 13;
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(20);
      doc.text(bodyLines, margin, y);
      y += bodyLines.length * 13 + 8;
    }
  }

  y += 12;
  ensureSpace(30);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`2. DETON 1 Conversations (${conversations.length} threads)`, margin, y);
  y += 18;

  for (const conv of conversations) {
    ensureSpace(28);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(`Thread: ${conv.title} (${conv.createdAtIso.slice(0, 10)})`, margin, y);
    y += 15;

    const msgs = messagesByConv[conv.id] || [];
    for (const msg of msgs) {
      const speaker = msg.role === 'user' ? 'You' : 'DETON 1';
      const lines = doc.splitTextToSize(`${speaker}: ${msg.text}`, maxWidth);
      ensureSpace(lines.length * 13 + 8);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(35);
      doc.text(lines, margin, y);
      y += lines.length * 12 + 6;
    }
    y += 10;
  }

  doc.save(`alterai_archive_${Date.now()}.pdf`);
}

export function exportPaymentsAsCsv(payments: PaymentRecord[]) {
  const rows = [
    ['InvoiceNumber', 'Plan', 'AmountUSD', 'Currency', 'Status', 'CardLast4', 'PaidAt'].join(','),
    ...payments.map((p) =>
      [p.invoiceNumber, p.planLabel, p.amountUsd.toFixed(2), p.currency, p.status, p.cardLast4, p.createdAtIso]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];
  const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  triggerFileDownload(blob, `alterai_payments_${Date.now()}.csv`);
}

export function exportInvoiceAsPdf(payment: PaymentRecord, profile: UserProfile) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 48;
  let y = 64;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('AlterAi Membership Receipt', margin, y);
  y += 28;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(`Invoice Number: ${payment.invoiceNumber}`, margin, y);
  y += 18;
  doc.text(`Billed To: ${profile.displayName} (${profile.email})`, margin, y);
  y += 18;
  doc.text(`Plan: ${payment.planLabel}`, margin, y);
  y += 18;
  doc.text(`Amount Paid: $${payment.amountUsd.toFixed(2)} ${payment.currency}`, margin, y);
  y += 18;
  doc.text(`Payment Method: Card ending in ${payment.cardLast4}`, margin, y);
  y += 18;
  doc.text(`Status: ${payment.status.toUpperCase()}`, margin, y);
  y += 18;
  doc.text(`Date: ${new Date(payment.createdAtIso).toUTCString()}`, margin, y);

  doc.save(`${payment.invoiceNumber}.pdf`);
}
