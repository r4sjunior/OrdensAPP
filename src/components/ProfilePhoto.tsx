"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { acharNaEscala } from "@/lib/escala";

const SIZE = 512;

// Recorta o centro da foto num quadrado e reduz para 512px (foto de celular tem vários MB).
async function squareJpeg(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    SIZE,
    SIZE
  );
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));
  return blob ? new File([blob], "avatar.jpg", { type: "image/jpeg" }) : file;
}

// Foto de perfil (guardada no Clerk). Só aparece na roleta do sorteio da Caixinha de Gela.
export default function ProfilePhoto() {
  const { user, isLoaded } = useUser();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const router = useRouter();
  // Nome e sobrenome só para a verificação da escala (Clerk unsafeMetadata; não vai para os rankings).
  const salvo = typeof user?.unsafeMetadata?.nomeEscala === "string" ? user.unsafeMetadata.nomeEscala : "";
  const [nome, setNome] = useState("");
  const [nomeBusy, setNomeBusy] = useState(false);
  const [nomeMsg, setNomeMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    if (isLoaded) setNome(salvo);
  }, [isLoaded, salvo]);
  const coluna = nome.trim() ? acharNaEscala(nome) : null;

  async function salvarNome(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setNomeBusy(true);
    setNomeMsg(null);
    try {
      await user.update({ unsafeMetadata: { ...user.unsafeMetadata, nomeEscala: nome.trim().replace(/\s+/g, " ") } });
      await user.reload();
      router.refresh();
      setNomeMsg({ ok: true, text: "Nome salvo! O topo do app já mostra sua escala de hoje." });
    } catch {
      setNomeMsg({ ok: false, text: "Não foi possível salvar o nome. Tente de novo." });
    } finally {
      setNomeBusy(false);
    }
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) {
      setMessage({ ok: false, text: "Escolha uma imagem." });
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      await user.setProfileImage({ file: await squareJpeg(file) });
      await user.reload();
      await fetch("/api/profile/avatar", { method: "POST" });
      setMessage({ ok: true, text: "Foto atualizada! Ela aparece nos rankings e na sua fatia da roleta." });
    } catch {
      setMessage({ ok: false, text: "Não foi possível trocar a foto. Tente outra imagem." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card p-6 text-center sm:p-10">
      <h1 className="font-display text-xl font-bold text-ink">Seu avatar</h1>
      <p className="mx-auto mt-1 max-w-sm text-sm text-inkSoft">
        Essa foto aparece nos rankings e na sua fatia da roleta do sorteio da Caixinha de Gela.
        Quem não adiciona foto aparece nos rankings com um ícone neutro.
      </p>

      <div className="mt-6 flex justify-center">
        {isLoaded && user ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.imageUrl}
            alt="Sua foto de perfil"
            className="h-36 w-36 animate-pop-in rounded-full object-cover shadow-lift ring-4 ring-stamp ring-offset-4 ring-offset-white"
          />
        ) : (
          <div className="h-36 w-36 animate-pulse rounded-full border-4 border-line bg-paperDim" />
        )}
      </div>

      <input ref={inputRef} type="file" accept="image/*" onChange={onFile} className="hidden" />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy || !user}
        className="btn-stamp mt-6 w-full sm:w-auto"
      >
        {busy ? "Enviando…" : "📷 Trocar foto"}
      </button>

      {message && (
        <p className={`mt-4 text-sm ${message.ok ? "text-teal" : "text-stamp"}`}>{message.text}</p>
      )}

      <form onSubmit={salvarNome} className="mx-auto mt-8 max-w-sm border-t border-line pt-6 text-left">
        <label htmlFor="nome-escala" className="text-xs font-semibold uppercase tracking-wide text-inkSoft">
          Nome e sobrenome
        </label>
        <p className="mt-0.5 text-xs text-inkSoft">
          Usado só para conferir sua escala e avisar no topo se você trabalha ou está de folga. Não aparece nos rankings.
        </p>
        <input
          id="nome-escala"
          className="field mt-2 w-full"
          placeholder="Ex.: Alex Pinheiro"
          autoComplete="name"
          maxLength={80}
          value={nome}
          onChange={(e) => {
            setNome(e.target.value);
            setNomeMsg(null);
          }}
          disabled={!user}
        />
        {nome.trim() && (
          <p className={`mt-1 text-xs ${coluna ? "text-teal" : "text-stamp"}`}>
            {coluna ? `✓ Na escala como: ${coluna}` : "Não achei esse nome na escala. Confira nome e sobrenome."}
          </p>
        )}
        <button
          type="submit"
          disabled={nomeBusy || !user || nome.trim() === salvo}
          className="btn-ghost mt-3 w-full py-2.5 font-semibold text-ink"
        >
          {nomeBusy ? "Salvando…" : "Salvar nome"}
        </button>
        {nomeMsg && <p className={`mt-2 text-sm ${nomeMsg.ok ? "text-teal" : "text-stamp"}`}>{nomeMsg.text}</p>}
      </form>
    </div>
  );
}
