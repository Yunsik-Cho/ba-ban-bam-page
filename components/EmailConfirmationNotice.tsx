import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export default function EmailConfirmationNotice({ onContinue }: { onContinue: () => void }) {
  return <main className="min-h-screen bg-neutral-950 text-white grid place-items-center px-6">
    <section className="w-full max-w-md rounded-3xl border border-white/10 bg-white/5 p-8 text-center shadow-2xl">
      <CheckCircle2 className="mx-auto mb-5 text-brand" size={52} aria-hidden="true" />
      <h1 className="text-3xl font-black">이메일 인증에 성공했습니다</h1>
      <p className="mt-3 text-sm text-gray-300">바보이반의 밤에 오신 것을 환영합니다.</p>
      <button type="button" onClick={onContinue} className="mt-7 w-full rounded-xl bg-brand py-3 font-bold text-white">사이트로 이동</button>
    </section>
  </main>;
}
