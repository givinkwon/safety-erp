"use client";

import { useState } from "react";

import { SignaturePad } from "@/components/ui/signature-pad";

type MobileSignFormProps = {
  documentId: string;
  action: (formData: FormData) => void;
  title: string;
  description: string;
};

export function MobileSignForm({ documentId, action, title, description }: MobileSignFormProps) {
  const [signatureDataUrl, setSignatureDataUrl] = useState("");

  return (
    <form action={action} className="mobile-card">
      <input type="hidden" name="document_id" value={documentId} />
      <input type="hidden" name="signature_data_url" value={signatureDataUrl} />
      <span>{title}</span>
      <strong>{description}</strong>
      <input name="signature_name" placeholder="서명자명" required />
      <textarea name="note" rows={3} placeholder="메모가 있으면 입력하세요." />
      <SignaturePad label="서명" value={signatureDataUrl} onChange={setSignatureDataUrl} />
      <button className="primary-button" type="submit" disabled={!signatureDataUrl}>
        확인 및 서명 제출
      </button>
    </form>
  );
}
