/* Núcleo compartilhado: normalização de nomes e criptografia dos registros.
 * Usado pela página pública (index.html) e pela ferramenta de preparo (admin/preparar-dados.html).
 *
 * Como funciona:
 *  - O nome digitado é normalizado (sem acento, minúsculo, sem "de/da/do/dos/das/e").
 *  - Do nome normalizado (+ campo extra opcional) deriva-se, via PBKDF2, uma chave de 512 bits:
 *      primeiros 128 bits  -> identificador do registro (para achar na base)
 *      últimos 256 bits    -> chave AES-GCM que decifra os dados do registro
 *  - A base publicada só contém identificadores e dados cifrados: não dá para listar nomes.
 */
(function (global) {
  "use strict";
  const PARTICULAS = new Set(["de", "da", "do", "das", "dos", "e", "d"]);
  const enc = new TextEncoder();
  const dec = new TextDecoder();

  function normalizarNome(s) {
    return (s || "")
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w && !PARTICULAS.has(w))
      .join(" ");
  }

  function normalizarExtra(s) {
    return (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9@.]/g, "");
  }

  const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const deB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

  async function derivar(nome, extra, saltB64, iteracoes) {
    const segredo = normalizarNome(nome) + "|" + normalizarExtra(extra);
    const material = await crypto.subtle.importKey("raw", enc.encode(segredo), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits(
      { name: "PBKDF2", salt: deB64(saltB64), iterations: iteracoes, hash: "SHA-256" }, material, 512);
    const id = hex(bits.slice(0, 16));
    const chave = await crypto.subtle.importKey("raw", bits.slice(32, 64), "AES-GCM", false, ["encrypt", "decrypt"]);
    return { id, chave };
  }

  async function cifrar(chave, objeto) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, chave, enc.encode(JSON.stringify(objeto)));
    return b64(iv) + "." + b64(ct);
  }

  async function decifrar(chave, pacote) {
    const [iv, ct] = pacote.split(".");
    const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: deB64(iv) }, chave, deB64(ct));
    return JSON.parse(dec.decode(pt));
  }

  /** Procura o nome na base. Retorna lista de registros (pode haver homônimos) ou []. */
  async function buscar(base, nome, extra) {
    if (!normalizarNome(nome)) return [];
    const { id, chave } = await derivar(nome, base.campoExtra ? extra : "", base.salt, base.iteracoes);
    const pacotes = base.registros[id] || [];
    const saida = [];
    for (const p of pacotes) saida.push({ ...(await decifrar(chave, p)), _codigo: id.slice(0, 10).toUpperCase() });
    return saida;
  }

  global.CertCore = { normalizarNome, normalizarExtra, derivar, cifrar, decifrar, buscar, b64 };
})(window);
