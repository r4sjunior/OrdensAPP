// Teste de rede feito pelo navegador do aparelho conectado à rede do cliente.
// O navegador não manda ICMP nem controla pacotes: ping, perda e MTU são medidos por
// requisições HTTP curtas; a "rota" mostra só até qual datacenter o tráfego chega.
// Download/upload usam os servidores do fast.com (Netflix) e preenchem os campos de velocidade
// do formulário; se o fast.com falhar, o teste cai nos servidores da Cloudflare. (O Speedtest da
// Ookla não pode ser acionado de outro site.)

const CF = "https://speed.cloudflare.com";

// fast.com: a API não é oficial e só responde ao próprio fast.com ou a uma origem "null". Por isso a
// lista de servidores é pedida de dentro de um iframe isolado (sandbox, origem "null"), que devolve
// só as URLs. Os servidores de teste da Netflix aceitam requisições de qualquer site. O token é o
// público que está no código do fast.com; se a Netflix trocar, o teste usa a Cloudflare até atualizar.
const FAST_TOKEN = "YXNkZmFzZGxmbnNkYWZoYXNkZmhrYWxm";
const FAST_API = `https://api.fast.com/netflix/speedtest?https=true&token=${FAST_TOKEN}&urlCount=10`;
const FAST_URL = /^https:\/\/[a-z0-9.-]+\.nflxvideo\.net\/speedtest\?/;

function fastTargets(): Promise<string[]> {
  if (typeof document === "undefined") return Promise.resolve([]);
  return new Promise((resolve) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.style.display = "none";
    let fim = false;
    const acabar = (urls: string[]) => {
      if (fim) return;
      fim = true;
      clearTimeout(t);
      window.removeEventListener("message", onMsg);
      frame.remove();
      resolve(urls);
    };
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frame.contentWindow) return;
      const lista: unknown = (e.data as { fast?: unknown } | null)?.fast;
      acabar(Array.isArray(lista) ? lista.filter((u): u is string => typeof u === "string" && FAST_URL.test(u)) : []);
    };
    const t = setTimeout(() => acabar([]), 6000);
    window.addEventListener("message", onMsg);
    frame.srcdoc =
      `<script>fetch(${JSON.stringify(FAST_API)}).then(function(r){return r.json()})` +
      `.then(function(j){parent.postMessage({fast:j.map(function(x){return x.url})},"*")})` +
      `.catch(function(){parent.postMessage({fast:[]},"*")})</script>`;
    document.body.appendChild(frame);
  });
}

// Troca ".../speedtest?..." por ".../speedtest/range/0-N?..." (formato usado pelo fast.com).
const fastRange = (url: string, fim: number) => url.replace("/speedtest?", `/speedtest/range/0-${fim}?`);

export type NetStep = { key: string; label: string };
export const NET_STEPS: NetStep[] = [
  { key: "ping", label: "Ping contínuo" },
  { key: "dns", label: "DNS" },
  { key: "ip", label: "IPv4 / IPv6" },
  { key: "mtu", label: "MTU" },
  { key: "http", label: "HTTP / HTTPS" },
  { key: "rota", label: "Rota" },
  { key: "bloat", label: "Download + Bufferbloat" },
  { key: "up", label: "Upload" },
];

// Com os dois servidores marcados, há uma etapa a mais: a velocidade na Cloudflare.
export const netSteps = (s: Servidores): NetStep[] =>
  s.fast && s.cf ? [...NET_STEPS, { key: "cf", label: "Velocidade na Cloudflare" }] : NET_STEPS;

const now = () => performance.now();
const bust = () => `${Date.now()}${Math.random().toString(36).slice(2, 8)}`;

async function timed(url: string, init: RequestInit = {}, timeout = 2500): Promise<number | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  const t0 = now();
  try {
    const r = await fetch(url, { cache: "no-store", ...init, signal: ctrl.signal });
    if (init.mode !== "no-cors" && !r.ok) return null;
    await r.arrayBuffer().catch(() => null);
    return now() - t0;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

const pingOnce = () => timed(`${CF}/__down?bytes=0&r=${bust()}`);

type PingStats = { enviados: number; perdidos: number; min: number; med: number; max: number; jitter: number };

function stats(rtts: (number | null)[]): PingStats | null {
  const ok = rtts.filter((v): v is number => v != null);
  if (!ok.length) return null;
  let jit = 0;
  for (let i = 1; i < ok.length; i++) jit += Math.abs(ok[i] - ok[i - 1]);
  return {
    enviados: rtts.length,
    perdidos: rtts.length - ok.length,
    min: Math.min(...ok),
    med: ok.reduce((a, b) => a + b, 0) / ok.length,
    max: Math.max(...ok),
    jitter: ok.length > 1 ? jit / (ok.length - 1) : 0,
  };
}

async function pingSerie(n: number, gap = 150) {
  const out: (number | null)[] = [];
  for (let i = 0; i < n; i++) {
    out.push(await pingOnce());
    if (gap) await new Promise((r) => setTimeout(r, gap));
  }
  return out;
}

async function download(seconds: number, urlDe: (i: number) => string, conexoes = 4) {
  const ctrl = new AbortController();
  let bytes = 0;
  const t0 = now();
  const fim = setTimeout(() => ctrl.abort(), seconds * 1000);
  const stream = async (i: number) => {
    while (!ctrl.signal.aborted) {
      try {
        const r = await fetch(urlDe(i), { cache: "no-store", signal: ctrl.signal });
        const reader = r.body?.getReader();
        if (!reader) return;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.byteLength;
        }
      } catch {
        return;
      }
    }
  };
  await Promise.all(Array.from({ length: conexoes }, (_, i) => stream(i)));
  clearTimeout(fim);
  const s = (now() - t0) / 1000;
  return bytes > 0 ? (bytes * 8) / s / 1e6 : null;
}

async function upload(seconds: number, urlDe: (i: number) => string, conexoes = 3) {
  const pedaco = new Uint8Array(2_000_000);
  const limite = now() + seconds * 1000;
  let bytes = 0;
  const t0 = now();
  const stream = async (i: number) => {
    while (now() < limite) {
      const ok = await timed(urlDe(i), { method: "POST", body: pedaco }, 15000);
      if (ok == null) return;
      bytes += pedaco.byteLength;
    }
  };
  await Promise.all(Array.from({ length: conexoes }, (_, i) => stream(i)));
  return bytes > 0 ? (bytes * 8) / ((now() - t0) / 1000) / 1e6 : null;
}

async function ipDe(url: string): Promise<string | null> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 4000);
  try {
    const r = await fetch(url, { cache: "no-store", signal: ctrl.signal });
    if (!r.ok) return null;
    const j: { ip?: string } = await r.json();
    return j.ip ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

async function dnsDoH(nome: string): Promise<{ ms: number; ok: boolean } | null> {
  const t0 = now();
  try {
    const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${nome}&type=A`, {
      headers: { accept: "application/dns-json" },
      cache: "no-store",
    });
    const j: { Status?: number; Answer?: unknown[] } = await r.json();
    return { ms: now() - t0, ok: j.Status === 0 && !!j.Answer?.length };
  } catch {
    return null;
  }
}

function notaBufferbloat(extra: number) {
  if (extra < 5) return "A+";
  if (extra < 30) return "A";
  if (extra < 60) return "B";
  if (extra < 200) return "C";
  if (extra < 400) return "D";
  return "F";
}

const ms = (v: number) => `${Math.round(v)} ms`;
const mbps = (v: number | null) =>
  v == null ? "falhou" : `${(v >= 100 ? Math.round(v) : Math.round(v * 10) / 10).toString().replace(".", ",")} Mbps`;

export type NetResult = { texto: string; down: number | null; up: number | null };

export type Servidores = { fast: boolean; cf: boolean };

export async function runNetTest(onStep: (key: string) => void, servidores: Servidores = { fast: true, cf: false }): Promise<NetResult> {
  const L: string[] = ["RELATÓRIO DE TESTE DE REDE"];

  // Tipo de conexão (o Chrome no Android informa; o iPhone não).
  const con = (navigator as Navigator & { connection?: { type?: string } }).connection?.type;
  if (con === "wifi") L.push("CONEXÃO DO APARELHO: Wi-Fi");
  else if (con === "cellular") L.push("CONEXÃO DO APARELHO: DADOS MÓVEIS (teste não reflete a rede do cliente)");
  else if (con === "ethernet") L.push("CONEXÃO DO APARELHO: cabo de rede");

  // Ping contínuo, jitter e perda.
  onStep("ping");
  const idle = stats(await pingSerie(20));
  if (idle) {
    const perda = (idle.perdidos / idle.enviados) * 100;
    L.push(`PING: mín ${ms(idle.min)} / méd ${ms(idle.med)} / máx ${ms(idle.max)}`);
    L.push(`JITTER: ${ms(idle.jitter)}`);
    L.push(`PERDA DE PACOTES: ${perda.toFixed(0)}% (${idle.perdidos}/${idle.enviados})`);
  } else {
    L.push("PING: sem resposta (sem conexão)");
    L.push("PERDA DE PACOTES: 100%");
    return { texto: L.join("\n"), down: null, up: null };
  }

  onStep("dns");
  const dns = await Promise.all(["google.com", "youtube.com", "whatsapp.net"].map(dnsDoH));
  const dnsOk = dns.filter((d) => d?.ok);
  L.push(
    dnsOk.length
      ? `DNS: OK, resolvendo (${dnsOk.length}/${dns.length}) em ${ms(Math.max(...dnsOk.map((d) => d!.ms)))}`
      : "DNS: FALHA na resolução de nomes"
  );

  onStep("ip");
  const [v4, v6] = await Promise.all([ipDe("https://api.ipify.org?format=json"), ipDe("https://api6.ipify.org?format=json")]);
  L.push(`IPv4: ${v4 ? "OK" : "indisponível"} / IPv6: ${v6 ? "OK" : "indisponível"}`);

  // MTU: pacotes grandes passando sem travar indicam MTU sem problema.
  onStep("mtu");
  const tamanhos = [1400, 1472, 1500, 9000];
  const mtu = await Promise.all(
    tamanhos.map((b) => timed(`${CF}/__up?r=${bust()}`, { method: "POST", body: new Uint8Array(b) }, 5000))
  );
  const mtuOk = mtu.every((v) => v != null);
  L.push(`MTU: ${mtuOk ? "OK, pacotes grandes (até 9000 bytes) trafegando" : "ATENÇÃO, falha com pacotes grandes"}`);

  onStep("http");
  const sites = ["https://www.google.com", "https://www.youtube.com", "https://web.whatsapp.com", "https://www.netflix.com"];
  const http = await Promise.all(sites.map((s) => timed(`${s}/favicon.ico?r=${bust()}`, { mode: "no-cors" }, 6000)));
  const httpOk = http.filter((v) => v != null).length;
  L.push(`HTTP/HTTPS: ${httpOk}/${sites.length} sites acessíveis (Google, YouTube, WhatsApp, Netflix)`);

  onStep("rota");
  let colo: string | undefined;
  try {
    const t = await (await fetch(`${CF}/cdn-cgi/trace?r=${bust()}`, { cache: "no-store" })).text();
    colo = /colo=(\w+)/.exec(t)?.[1];
    L.push(`ROTA: tráfego chegando ao datacenter ${colo ?? "?"} em ${ms(idle.min)}`);
  } catch {
    L.push("ROTA: não foi possível identificar");
  }

  // Velocidade nos servidores escolhidos. O bufferbloat (ping na Cloudflare) é medido durante o
  // download do primeiro servidor. Os campos do formulário recebem o 1º servidor que funcionar.
  // A lista do fast.com mistura cidades (nat001 = Natal, pav001 = Pau dos Ferros, jdo001 = Juazeiro
  // do Norte, for002 = Fortaleza...). Usa só os de Natal; sem nenhum de Natal, usa a lista toda.
  const todosFast = servidores.fast ? await fastTargets() : [];
  const natal = todosFast.filter((u) => /-nat\d+-/.test(new URL(u).hostname));
  const fast = natal.length ? natal : todosFast;
  const ordem: ("fast" | "cf")[] = [];
  if (servidores.fast && fast.length) ordem.push("fast");
  if (servidores.cf || !ordem.length) ordem.push("cf");
  if (servidores.fast && !fast.length) {
    L.push(`FAST.COM: indisponível no momento${servidores.cf ? "" : ", velocidade medida na Cloudflare"}`);
  }

  let carga: PingStats | null = null;
  let downForm: number | null = null;
  let upForm: number | null = null;
  for (const [n, srv] of ordem.entries()) {
    const sobCarga: (number | null)[] = [];
    let medindo = n === 0;
    const pingLoop = (async () => {
      await new Promise((r) => setTimeout(r, 1500));
      while (medindo) {
        sobCarga.push(await pingOnce());
        await new Promise((r) => setTimeout(r, 200));
      }
    })();
    onStep(n === 0 ? "bloat" : "cf");
    const down =
      srv === "fast"
        ? await download(8, (i) => fastRange(fast[i % fast.length], 26214400), Math.max(4, fast.length))
        : await download(8, () => `${CF}/__down?bytes=25000000&r=${bust()}`);
    medindo = false;
    await pingLoop;
    if (n === 0) {
      carga = down != null ? stats(sobCarga) : null;
      onStep("up");
    }
    const up =
      srv === "fast"
        ? await upload(6, (i) => fastRange(fast[i % fast.length], 0))
        : await upload(6, () => `${CF}/__up?r=${bust()}`);
    const nome =
      srv === "fast"
        ? `FAST.COM (servidor Netflix${natal.length ? " em Natal" : ""} ${new URL(fast[0]).hostname.split(".")[0]})`
        : `CLOUDFLARE (datacenter ${colo ?? "?"})`;
    L.push(`${nome}: download ${mbps(down)} / upload ${mbps(up)}`);
    // fast.com marcado sozinho e falhou: mede na Cloudflare para não ficar sem velocidade.
    if (srv === "fast" && down == null && up == null && !ordem.includes("cf")) ordem.push("cf");
    if (downForm == null && upForm == null) {
      downForm = down;
      upForm = up;
    }
  }
  if (carga) {
    const extra = Math.max(0, carga.med - idle.med);
    L.push(`BUFFERBLOAT: nota ${notaBufferbloat(extra)} (+${Math.round(extra)} ms sob carga)`);
  } else {
    L.push("BUFFERBLOAT: não foi possível medir");
  }

  const arred = (v: number | null) => (v == null ? null : v >= 100 ? Math.round(v) : Math.round(v * 10) / 10);
  return { texto: L.join("\n"), down: arred(downForm), up: arred(upForm) };
}
