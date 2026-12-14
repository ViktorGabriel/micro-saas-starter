"use client";

/** Último recurso: substitui o layout raiz quando ele próprio falha. Sem dependências. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="pt-BR">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "4rem 1.5rem", maxWidth: 480, margin: "0 auto", color: "#0f1b2d" }}>
        <h1 style={{ fontSize: 24 }}>O Faro encontrou um erro inesperado.</h1>
        <p style={{ color: "#586274" }}>Recarregue a página. Se continuar, informe o código ao suporte.</p>
        {error.digest ? <code>{error.digest}</code> : null}
        <p>
          <button type="button" onClick={reset} style={{ marginTop: 16, padding: "8px 16px" }}>
            Tentar de novo
          </button>
        </p>
      </body>
    </html>
  );
}
