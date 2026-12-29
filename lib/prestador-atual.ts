import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";

export const COOKIE_PRESTADOR_ATUAL = "prestador_atual";

export interface PrestadorResumo {
  readonly id: string;
  readonly razao_social: string;
  readonly cnpj: string;
}

/**
 * Um usuário pode ser membro de mais de uma empresa (ex: contador atendendo
 * vários clientes - ver [[reference-nfse-multi-empresa]]). Quando há mais de
 * uma, a empresa "atual" vem de um cookie (setado em /empresas); com só uma,
 * não tem ambiguidade e ela já é a atual.
 */
export async function resolverPrestadorAtual(
  supabase: SupabaseClient,
): Promise<{ lista: readonly PrestadorResumo[]; atual: PrestadorResumo | null }> {
  const { data } = await supabase
    .from("prestadores")
    .select("id, razao_social, cnpj")
    .order("razao_social");

  const lista = data ?? [];
  if (lista.length === 0) return { lista, atual: null };
  if (lista.length === 1) return { lista, atual: lista[0] ?? null };

  const cookieStore = await cookies();
  const idSelecionado = cookieStore.get(COOKIE_PRESTADOR_ATUAL)?.value;
  const atual = lista.find((p) => p.id === idSelecionado) ?? null;
  return { lista, atual };
}
