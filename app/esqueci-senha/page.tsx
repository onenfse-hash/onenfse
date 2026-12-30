"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { Alert, Button, Card, Field, Input, PageShell } from "@/app/ui";
import { Turnstile, type TurnstileHandle } from "@/app/turnstile";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export default function EsqueciSenhaPage() {
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const turnstileRef = useRef<TurnstileHandle>(null);

  async function enviarLink(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/redefinir-senha`,
      captchaToken: captchaToken ?? undefined,
    });
    setCarregando(false);
    if (error) {
      setErro(error.message);
      turnstileRef.current?.reset();
      return;
    }
    setEnviado(true);
  }

  if (enviado) {
    return (
      <PageShell>
        <Card>
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Verifique seu e-mail</h1>
            <p className="mt-3 text-sm text-slate-500">
              Se houver uma conta com o e-mail <strong className="text-slate-700">{email}</strong>, enviamos
              um link pra redefinir a senha.
            </p>
            <Link href="/login" className="mt-5 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-700">
              Voltar para o login
            </Link>
          </div>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <Card>
        <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">Esqueci minha senha</h1>
        <p className="mb-6 text-sm text-slate-500">Informe seu e-mail e enviaremos um link pra redefinir.</p>
        <form onSubmit={enviarLink} className="flex flex-col gap-4">
          <Field>
            <Input
              type="email"
              placeholder="E-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </Field>
          {TURNSTILE_SITE_KEY ? (
            <Turnstile ref={turnstileRef} siteKey={TURNSTILE_SITE_KEY} onVerify={setCaptchaToken} />
          ) : null}
          {erro && <Alert tone="error">{erro}</Alert>}
          <Button type="submit" disabled={carregando || (!!TURNSTILE_SITE_KEY && !captchaToken)}>
            {carregando ? "Enviando..." : "Enviar link de redefinição"}
          </Button>
        </form>
        <Link href="/login" className="mt-5 block text-center text-sm font-medium text-indigo-600 hover:text-indigo-700">
          Voltar para o login
        </Link>
      </Card>
    </PageShell>
  );
}
