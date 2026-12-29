"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { Alert, Button, Card, Field, Input, PageShell } from "@/app/ui";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [aguardandoConfirmacao, setAguardandoConfirmacao] = useState(false);

  async function cadastrar(e: FormEvent) {
    e.preventDefault();
    setErro(null);

    if (senha.length < 6) {
      setErro("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (senha !== confirmarSenha) {
      setErro("As senhas não coincidem.");
      return;
    }

    setCarregando(true);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({ email, password: senha });
    setCarregando(false);

    if (error) {
      setErro(error.message);
      return;
    }

    if (data.session) {
      // Confirmação de e-mail desligada neste projeto - já entra direto.
      router.push("/");
      router.refresh();
      return;
    }

    // Confirmação de e-mail ligada - precisa clicar no link enviado.
    setAguardandoConfirmacao(true);
  }

  if (aguardandoConfirmacao) {
    return (
      <PageShell>
        <Card>
          <div className="text-center">
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">
              Confirme seu e-mail
            </h1>
            <p className="mt-3 text-sm text-slate-500">
              Enviamos um link de confirmação para <strong className="text-slate-700">{email}</strong>.
              Clique nele para ativar sua conta e depois faça login.
            </p>
            <Link
              href="/login"
              className="mt-5 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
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
        <h1 className="mb-6 text-lg font-semibold tracking-tight text-slate-900">Criar conta</h1>
        <form onSubmit={cadastrar} className="flex flex-col gap-4">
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
              placeholder="Senha (mínimo 6 caracteres)"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              required
            />
          </Field>
          <Field>
            <Input
              type="password"
              placeholder="Confirmar senha"
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              required
            />
          </Field>
          {erro && <Alert tone="error">{erro}</Alert>}
          <Button type="submit" disabled={carregando}>
            {carregando ? "Criando conta..." : "Criar conta"}
          </Button>
        </form>
        <Link
          href="/login"
          className="mt-5 block text-center text-sm font-medium text-indigo-600 hover:text-indigo-700"
        >
          Já tem conta? Entrar
        </Link>
      </Card>
    </PageShell>
  );
}
