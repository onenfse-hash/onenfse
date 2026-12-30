"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { Alert, Button, Card, Field, Input, PageShell } from "@/app/ui";

export default function RedefinirSenhaPage() {
  const router = useRouter();
  const [status, setStatus] = useState<"verificando" | "pronto" | "invalido">("verificando");
  const [novaSenha, setNovaSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    const supabase = createClient();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") {
        setStatus("pronto");
      }
    });

    const semSessao = setTimeout(() => {
      setStatus((atual) => (atual === "verificando" ? "invalido" : atual));
    }, 4000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(semSessao);
    };
  }, []);

  async function redefinir(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    if (novaSenha.length < 6) {
      setErro("A senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (novaSenha !== confirmarSenha) {
      setErro("As senhas não coincidem.");
      return;
    }
    setCarregando(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: novaSenha });
    setCarregando(false);
    if (error) {
      setErro(error.message);
      return;
    }
    router.push("/");
    router.refresh();
  }

  if (status === "verificando") {
    return (
      <PageShell>
        <Card>
          <p className="text-center text-sm text-slate-500">Verificando o link...</p>
        </Card>
      </PageShell>
    );
  }

  if (status === "invalido") {
    return (
      <PageShell>
        <Card>
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Link inválido ou expirado</h1>
            <p className="mt-3 text-sm text-slate-500">
              Peça um novo link de redefinição de senha.
            </p>
            <Link
              href="/esqueci-senha"
              className="mt-5 inline-block text-sm font-medium text-indigo-600 hover:text-indigo-700"
            >
              Pedir novo link
            </Link>
          </div>
        </Card>
      </PageShell>
    );
  }

  return (
    <PageShell>
      <Card>
        <h1 className="mb-1 text-2xl font-bold tracking-tight text-slate-900">Nova senha</h1>
        <p className="mb-6 text-sm text-slate-500">Escolha uma nova senha pra sua conta.</p>
        <form onSubmit={redefinir} className="flex flex-col gap-4">
          <Field>
            <Input
              type="password"
              placeholder="Nova senha (mínimo 6 caracteres)"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              required
            />
          </Field>
          <Field>
            <Input
              type="password"
              placeholder="Confirmar nova senha"
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              required
            />
          </Field>
          {erro && <Alert tone="error">{erro}</Alert>}
          <Button type="submit" disabled={carregando}>
            {carregando ? "Salvando..." : "Redefinir senha"}
          </Button>
        </form>
      </Card>
    </PageShell>
  );
}
