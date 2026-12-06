'use client';

import { useRef } from 'react';
import { afmeldDenneEnhed } from '@/lib/push-log-ud';

// P93c: "Log ud"-knappen (menuen, mobilmenuen og Værkstedet). Før formularen
// sendes til /logout, afmeldes denne enheds push, og adressen sendes med, så
// serveren også sletter rækken. Virker også uden JavaScript (så sendes
// formularen bare som før).
export default function LogUdForm({ children }: { children: React.ReactNode }) {
  const klar = useRef(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (klar.current) return;
    e.preventDefault();
    const form = e.currentTarget;
    klar.current = true;
    const endpoint = await afmeldDenneEnhed();
    const felt = form.elements.namedItem('endpoint') as HTMLInputElement | null;
    if (felt && endpoint) felt.value = endpoint;
    form.submit();
  }

  return (
    <form action="/logout" method="post" onSubmit={onSubmit}>
      <input type="hidden" name="endpoint" defaultValue="" />
      {children}
    </form>
  );
}
