"use client";

import { useEffect, useRef } from "react";

type MobileEntryAutoSubmitProps = {
  entryToken: string;
  action: (formData: FormData) => void;
};

export function MobileEntryAutoSubmit({ entryToken, action }: MobileEntryAutoSubmitProps) {
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    formRef.current?.requestSubmit();
  }, []);

  return (
    <form ref={formRef} action={action} className="mobile-card">
      <input type="hidden" name="entry_token" value={entryToken} />
      <span>모바일 진입 링크 확인</span>
      <strong>진입 링크를 확인하고 있습니다.</strong>
    </form>
  );
}
