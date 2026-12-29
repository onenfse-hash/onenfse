"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

const LINK_TAXLINGO = "https://www.taxlingo.com.br/";
const LINK_ONEMONITOR = "https://onemonitor-kappa.vercel.app/";
const LINK_1ACT = "https://1act.com.br";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-base font-bold text-white">
        1
      </span>
      <span className="text-lg font-bold tracking-tight text-slate-900">
        One<span className="text-indigo-600">NFSe</span>
      </span>
    </Link>
  );
}

function ProdutosDropdown() {
  const [aberto, setAberto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function aoClicarFora(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setAberto(false);
    }
    document.addEventListener("click", aoClicarFora);
    return () => document.removeEventListener("click", aoClicarFora);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        className="flex items-center gap-1 text-sm font-medium text-slate-600 transition hover:text-indigo-600"
      >
        Produtos
        <svg width="10" height="6" viewBox="0 0 10 6" fill="none" className={`transition ${aberto ? "rotate-180" : ""}`}>
          <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {aberto ? (
        <div className="absolute left-0 top-full z-20 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg shadow-slate-200/60">
          <a
            href={LINK_TAXLINGO}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-indigo-600"
          >
            Taxlingo
          </a>
          <a
            href={LINK_ONEMONITOR}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-indigo-600"
          >
            OneMonitor
          </a>
        </div>
      ) : null}
    </div>
  );
}

export function MarketingHeader() {
  const [menuAberto, setMenuAberto] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Logo />

        <nav className="hidden items-center gap-7 md:flex">
          <ProdutosDropdown />
          <Link href="/documentacao" className="text-sm font-medium text-slate-600 transition hover:text-indigo-600">
            Documentação
          </Link>
          <Link href="/planos" className="text-sm font-medium text-slate-600 transition hover:text-indigo-600">
            Planos
          </Link>
          <a
            href={LINK_1ACT}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-slate-600 transition hover:text-indigo-600"
          >
            Blog
          </a>
          <Link href="/login" className="text-sm font-medium text-slate-600 transition hover:text-indigo-600">
            Login
          </Link>
        </nav>

        <div className="hidden md:block">
          <Link
            href="/signup"
            className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-500 hover:shadow-md"
          >
            Criar conta grátis
          </Link>
        </div>

        <button
          type="button"
          aria-label="Abrir menu"
          onClick={() => setMenuAberto((v) => !v)}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 md:hidden"
        >
          <svg width="18" height="14" viewBox="0 0 18 14" fill="none">
            <path d="M0 1h18M0 7h18M0 13h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {menuAberto ? (
        <nav className="flex flex-col gap-1 border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <a href={LINK_TAXLINGO} target="_blank" rel="noopener noreferrer" className="rounded-lg px-2 py-2 text-sm font-medium text-slate-700">
            Taxlingo
          </a>
          <a href={LINK_ONEMONITOR} target="_blank" rel="noopener noreferrer" className="rounded-lg px-2 py-2 text-sm font-medium text-slate-700">
            OneMonitor
          </a>
          <Link href="/documentacao" className="rounded-lg px-2 py-2 text-sm font-medium text-slate-700">
            Documentação
          </Link>
          <Link href="/planos" className="rounded-lg px-2 py-2 text-sm font-medium text-slate-700">
            Planos
          </Link>
          <a href={LINK_1ACT} target="_blank" rel="noopener noreferrer" className="rounded-lg px-2 py-2 text-sm font-medium text-slate-700">
            Blog
          </a>
          <Link href="/login" className="rounded-lg px-2 py-2 text-sm font-medium text-slate-700">
            Login
          </Link>
          <Link href="/signup" className="mt-1 rounded-lg bg-indigo-600 px-3 py-2 text-center text-sm font-semibold text-white">
            Criar conta grátis
          </Link>
        </nav>
      ) : null}
    </header>
  );
}

function FooterColuna({ titulo, children }: { readonly titulo: string; readonly children: ReactNode }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{titulo}</p>
      <div className="mt-3 flex flex-col gap-2.5">{children}</div>
    </div>
  );
}

function FooterLink({ href, external, children }: { readonly href: string; readonly external?: boolean; readonly children: ReactNode }) {
  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-sm text-slate-600 transition hover:text-indigo-600"
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className="text-sm text-slate-600 transition hover:text-indigo-600">
      {children}
    </Link>
  );
}

export function MarketingFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.2fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-slate-500">
            Emissor de NFS-e Padrão Nacional. Um produto One Act.
          </p>
        </div>

        <FooterColuna titulo="Produto">
          <FooterLink href="/">Início</FooterLink>
          <FooterLink href="/documentacao">Documentação</FooterLink>
          <FooterLink href="/planos">Planos e preços</FooterLink>
          <FooterLink href="/login">Entrar</FooterLink>
          <FooterLink href="/signup">Criar conta grátis</FooterLink>
        </FooterColuna>

        <FooterColuna titulo="One Act">
          <FooterLink href={LINK_1ACT} external>
            Site da 1Act
          </FooterLink>
          <FooterLink href={LINK_TAXLINGO} external>
            Taxlingo
          </FooterLink>
          <FooterLink href={LINK_ONEMONITOR} external>
            OneMonitor
          </FooterLink>
        </FooterColuna>
      </div>
      <div className="border-t border-slate-200 px-4 py-5 text-center text-xs text-slate-400 sm:px-6">
        © {new Date().getFullYear()} One Act. Todos os direitos reservados.
      </div>
    </footer>
  );
}
