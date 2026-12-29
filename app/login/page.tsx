"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { Alert, Button, Card, Field, Input, PageShell } from "@/app/ui";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    setCarregando(false);
    if (error) {
      setErro(error.message);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <PageShell>
      <Card>
        <h1 className="mb-1 text-lg font-semibold tracking-tight text-slate-900">
          Emissor de NFS-e
        </h1>
        <p className="mb-6 text-sm text-slate-500">One Act</p>
        <form onSubmit={entrar} className="flex flex-col gap-4">
          <Field>
            <Input
              type="email"
              placeholder="E-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </Field>
          <Field>
            <Input
              type="password"
              placeholder="Senha"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
            />
          </Field>
          {erro && <Alert tone="error">{erro}</Alert>}
          <Button type="submit" disabled={carregando}>
            {carregando ? "Entrando..." : "Entrar"}
          </Button>
        </form>
        <Link
          href="/signup"
          className="mt-5 block text-center text-sm font-medium text-indigo-600 hover:text-indigo-700"
        >
          Não tem conta? Criar conta
        </Link>
      </Card>
    </PageShell>
  );
}
