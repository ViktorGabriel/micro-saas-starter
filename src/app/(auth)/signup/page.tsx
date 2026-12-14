import type { Metadata } from "next";
import Link from "next/link";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Criar conta" };

type Props = { searchParams: Promise<{ next?: string }> };

export default async function SignupPage({ searchParams }: Props) {
  const { next } = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Criar sua conta</h1>
      <p className="mt-1 text-sm text-muted">Grátis, sem cartão. O dashboard já vem com dados de exemplo.</p>
      <SignupForm next={next} />
      <p className="mt-6 text-center text-sm text-muted">
        Já tem conta?{" "}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-medium text-brand underline-offset-4 hover:underline">
          Entrar
        </Link>
      </p>
    </>
  );
}
