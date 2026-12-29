import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

export function PageShell({ children, wide = false }: { readonly children: ReactNode; readonly wide?: boolean }) {
  return (
    <main className="flex min-h-screen items-start justify-center bg-slate-50 px-4 py-10 sm:py-16">
      <div className={`w-full ${wide ? "max-w-2xl" : "max-w-md"}`}>{children}</div>
    </main>
  );
}

export function Card({ children }: { readonly children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md shadow-slate-200/50 sm:p-9">
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  nav,
}: {
  readonly title: string;
  readonly nav?: ReactNode;
}) {
  return (
    <div className="mb-7 flex items-center justify-between gap-4">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
      {nav ? <div className="flex items-center gap-4">{nav}</div> : null}
    </div>
  );
}

export function EmpresaAtualBar({
  nome,
  mostrarTrocar = false,
}: {
  readonly nome: string;
  readonly mostrarTrocar?: boolean;
}) {
  return (
    <div className="mb-6 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm">
      <span className="truncate text-slate-600">
        <span className="text-slate-400">Empresa:</span> <span className="font-semibold text-slate-900">{nome}</span>
      </span>
      {mostrarTrocar ? (
        <Link href="/empresas" className="shrink-0 font-semibold text-indigo-600 hover:text-indigo-700">
          Trocar
        </Link>
      ) : null}
    </div>
  );
}

export function NavLink({ href, children }: { readonly href: string; readonly children: ReactNode }) {
  return (
    <Link href={href} className="text-sm font-medium text-slate-500 transition hover:text-indigo-600">
      {children}
    </Link>
  );
}

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  const { className, ...rest } = props;
  return <input className={`${inputClass} ${className ?? ""}`} {...rest} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const { className, ...rest } = props;
  return <textarea className={`${inputClass} ${className ?? ""}`} {...rest} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  const { className, ...rest } = props;
  return <select className={`${inputClass} ${className ?? ""}`} {...rest} />;
}

export function Field({
  label,
  hint,
  children,
}: {
  readonly label?: string;
  readonly hint?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {label ? <label className="text-sm font-medium text-slate-700">{label}</label> : null}
      {children}
      {hint ? <span className="text-xs text-slate-400">{hint}</span> : null}
    </div>
  );
}

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

const variantClass: Record<ButtonVariant, string> = {
  primary:
    "bg-indigo-600 text-white hover:bg-indigo-500 hover:shadow-md disabled:hover:bg-indigo-600 disabled:hover:shadow-sm shadow-sm shadow-indigo-200",
  secondary:
    "border border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50 disabled:hover:bg-white",
  danger: "bg-red-600 text-white hover:bg-red-500 disabled:hover:bg-red-600",
  ghost: "text-slate-500 hover:text-slate-900 disabled:hover:text-slate-500",
};

export function Button({
  variant = "primary",
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { readonly variant?: ButtonVariant }) {
  const base =
    variant === "ghost"
      ? "text-sm font-medium transition disabled:opacity-50"
      : "inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";
  return <button className={`${base} ${variantClass[variant]} ${className ?? ""}`} {...rest} />;
}

export function Alert({ tone, children }: { readonly tone: "error" | "success" | "warning"; readonly children: ReactNode }) {
  const toneClass = {
    error: "bg-red-50 text-red-700 border-red-200",
    success: "bg-emerald-50 text-emerald-700 border-emerald-200",
    warning: "bg-amber-50 text-amber-800 border-amber-200",
  }[tone];
  return <div className={`rounded-lg border px-3 py-2 text-sm ${toneClass}`}>{children}</div>;
}
