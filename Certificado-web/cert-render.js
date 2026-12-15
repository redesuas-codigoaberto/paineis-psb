/* Desenha frente e verso em canvas (2000 x 1414 px = A4 paisagem) e monta o PDF com jsPDF. */
(function (global) {
  "use strict";
  const W = 2000, H = 1414;
  const COR = { verde: "#5f8f17", verdeEsc: "#3d6b12", laranja: "#d35f27", azul: "#0a69a6", amarelo: "#ddb926", texto: "#555" };

  const UFS = {
    AC: ["do", "Acre"], AL: ["de", "Alagoas"], AP: ["do", "Amapá"], AM: ["do", "Amazonas"], BA: ["da", "Bahia"],
    CE: ["do", "Ceará"], ES: ["do", "Espírito Santo"], GO: ["de", "Goiás"], MA: ["do", "Maranhão"],
    MT: ["de", "Mato Grosso"], MS: ["de", "Mato Grosso do Sul"], MG: ["de", "Minas Gerais"], PA: ["do", "Pará"],
    PB: ["da", "Paraíba"], PR: ["do", "Paraná"], PE: ["de", "Pernambuco"], PI: ["do", "Piauí"],
    RJ: ["do", "Rio de Janeiro"], RN: ["do", "Rio Grande do Norte"], RS: ["do", "Rio Grande do Sul"],
    RO: ["de", "Rondônia"], RR: ["de", "Roraima"], SC: ["de", "Santa Catarina"], SP: ["de", "São Paulo"],
    SE: ["de", "Sergipe"], TO: ["do", "Tocantins"], DF: ["do", "Distrito Federal"],
  };
  const semAcento = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const POR_NOME = Object.fromEntries(Object.entries(UFS).map(([uf, [, n]]) => [semAcento(n), uf]));

  const FILTROS = {
    do_estado(v) {
      const uf = UFS[(v || "").trim().toUpperCase()] ? v.trim().toUpperCase() : POR_NOME[semAcento(v || "")];
      if (!uf) return "do Estado de " + v;
      const [prep, nome] = UFS[uf];
      return uf === "DF" ? "do Distrito Federal" : `do Estado ${prep} ${nome}`;
    },
    representante(v) {
      return (v || "").trim() ? "representante " + FILTROS.do_estado(v) + ", " : "";
    },
    maiusculas: (v) => (v || "").toUpperCase(),
  };

  function preencher(modelo, dados) {
    return modelo.replace(/\{\{\s*([\w]+)\s*(?:\|\s*(\w+)\s*)?\}\}/g, (_, campo, filtro) => {
      const v = dados[campo] ?? "";
      return filtro && FILTROS[filtro] ? FILTROS[filtro](String(v)) : String(v);
    });
  }

  const cacheImg = {};
  function imagem(src) {
    if (!src) return Promise.resolve(null);
    return (cacheImg[src] ||= new Promise((ok, erro) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => erro(new Error("Imagem não encontrada: " + src));
      i.src = src;
    }));
  }

  let fontesProntas;
  function carregarFontes(base) {
    return (fontesProntas ||= Promise.all(
      [[400, "lexend-latin-400-normal.woff"], [600, "lexend-latin-600-normal.woff"]].map(async ([peso, arq]) => {
        const f = new FontFace("Lexend", `url(${base}assets/fontes/${arq})`, { weight: String(peso) });
        document.fonts.add(await f.load());
      })));
  }

  function quebrarLinhas(ctx, texto, largura) {
    const linhas = [];
    for (const paragrafo of texto.split("\n")) {
      let linha = "";
      for (const palavra of paragrafo.split(/\s+/).filter(Boolean)) {
        const teste = linha ? linha + " " + palavra : palavra;
        if (ctx.measureText(teste).width > largura && linha) { linhas.push(linha); linha = palavra; }
        else linha = teste;
      }
      linhas.push(linha);
    }
    return linhas;
  }

  function novoCanvas() {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "alphabetic";
    return [c, ctx];
  }

  async function desenharFrente(cfg, p, base) {
    const [c, ctx] = novoCanvas();
    const fundo = await imagem(base + cfg.frente.fundo);
    if (fundo) ctx.drawImage(fundo, 0, 0, W, H);

    // Nome (diminui a fonte se for muito longo)
    let tam = 52;
    ctx.fillStyle = COR.verdeEsc;
    do { ctx.font = `600 ${tam}px Lexend`; tam -= 2; } while (ctx.measureText(p.nome).width > 1460 && tam > 30);
    ctx.fillText(p.nome, 284, 700);

    // Texto do evento
    ctx.font = "400 33px Lexend";
    ctx.fillStyle = COR.texto;
    quebrarLinhas(ctx, preencher(cfg.frente.texto, p), 1460).slice(0, 6)
      .forEach((l, i) => ctx.fillText(l, 284, 758 + i * 45));

    // Assinatura
    const ass = await imagem(cfg.frente.assinaturaImagem ? base + cfg.frente.assinaturaImagem : "");
    if (ass) {
      const h = 100, w = Math.min(360, (ass.width / ass.height) * h);
      ctx.drawImage(ass, 1010 - w / 2, 1018 - h, w, h);
    }
    if (cfg.frente.signatario) {
      ctx.font = "400 30px Lexend"; ctx.fillStyle = "#444"; ctx.textAlign = "center";
      ctx.fillText(cfg.frente.signatario, 1000, 1005);
    }
    rodapeCodigo(ctx, p._codigo);
    return c;
  }

  function rodapeCodigo(ctx, codigo) {
    ctx.font = "400 18px Lexend"; ctx.fillStyle = "#777"; ctx.textAlign = "center";
    ctx.fillText("Código de verificação: " + codigo, W / 2, H - 14);
    ctx.textAlign = "left";
  }

  async function desenharVerso(cfg, p, base) {
    const [c, ctx] = novoCanvas();
    const v = cfg.verso;
    const fundo = await imagem(v.fundo ? base + v.fundo : "");
    if (fundo) ctx.drawImage(fundo, 0, 0, W, H);
    else {
      // Verso padrão: faixas nas cores da arte da frente
      const faixa = [COR.verde, COR.amarelo, COR.laranja, COR.azul];
      faixa.forEach((cor, i) => { ctx.fillStyle = cor; ctx.fillRect(i * (W / 4), 0, W / 4, 22); });
      ctx.fillStyle = COR.azul; ctx.beginPath(); ctx.arc(W + 40, H + 40, 260, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = COR.amarelo; ctx.beginPath(); ctx.arc(-60, H + 60, 230, 0, Math.PI * 2); ctx.fill();
    }

    ctx.fillStyle = COR.verde; ctx.font = "600 60px Lexend";
    ctx.fillText(v.titulo, 150, 150);
    ctx.fillStyle = COR.texto; ctx.font = "400 28px Lexend";
    const sub = quebrarLinhas(ctx, v.subtitulo || cfg.evento.nome, 1700);
    sub.forEach((l, i) => ctx.fillText(l, 150, 200 + i * 38));

    // Nota final (opcional): reservada no rodapé, acima da carga horária
    const baseNota = cfg.evento.cargaHoraria ? 1272 : 1330;
    let topoNota = baseNota;
    if (v.nota) {
      ctx.font = "400 26px Lexend";
      const linhasNota = quebrarLinhas(ctx, v.nota, 1700);
      topoNota = baseNota - linhasNota.length * 36;
      ctx.strokeStyle = COR.verde; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(150, topoNota - 22); ctx.lineTo(400, topoNota - 22); ctx.stroke();
      ctx.fillStyle = "#444";
      linhasNota.forEach((l, i) => ctx.fillText(l, 150, topoNota + 14 + i * 36));
    }

    // Módulos em até duas colunas
    const colunas = [150, 1050], largura = 800, topo = 220 + sub.length * 38 + 30;
    const limite = (v.nota ? topoNota - 50 : 1270);
    let col = 0, y = topo;
    const pular = (altura) => {
      if (y + altura > limite && col === 0) { col = 1; y = topo; }
    };
    const simples = v.modulos.every((m) => !(m.topicos && m.topicos.length));
    if (simples) {
      // Lista numerada: só títulos. Diminui a letra até caber no espaço disponível.
      let fonte = 31, itens, colunasItens;
      for (; fonte >= 22; fonte--) {
        const lh = Math.round(fonte * 1.35), gap = Math.round(fonte * 0.85);
        ctx.font = `400 ${fonte}px Lexend`;
        itens = v.modulos.map((m, i) => {
          const linhas = quebrarLinhas(ctx, m.titulo + (m.carga ? ` (${m.carga})` : ""), largura - 70);
          return { n: m.numero ?? i + 1, linhas, alt: Math.max(44, linhas.length * lh) + gap, lh };
        });
        const metade = itens.reduce((s, it) => s + it.alt, 0) / 2;
        colunasItens = [[], []]; let ac = 0, c0 = 0;
        for (const it of itens) {
          const k = c0 === 1 || (ac > 0 && ac + it.alt / 2 > metade) ? 1 : 0;
          c0 = k; colunasItens[k].push(it); if (k === 0) ac += it.alt;
        }
        const altMax = Math.max(...colunasItens.map((cs) => cs.reduce((s, it) => s + it.alt, 0)));
        if (topo + altMax <= limite) break;
      }
      colunasItens.forEach((lista, k) => {
        let yy = topo;
        for (const it of lista) {
          const x = colunas[k];
          ctx.fillStyle = COR.laranja; ctx.beginPath(); ctx.arc(x + 22, yy + 22, 22, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#fff"; ctx.font = "600 22px Lexend"; ctx.textAlign = "center";
          ctx.fillText(String(it.n), x + 22, yy + 30); ctx.textAlign = "left";
          ctx.fillStyle = "#444"; ctx.font = `400 ${fonte}px Lexend`;
          it.linhas.forEach((l, j) => ctx.fillText(l, x + 62, yy + 22 + fonte * 0.35 + j * it.lh));
          yy += it.alt;
        }
      });
    }
    for (const m of simples ? [] : v.modulos) {
      ctx.font = "600 30px Lexend";
      const tituloLinhas = quebrarLinhas(ctx, m.titulo + (m.carga ? `  (${m.carga})` : ""), largura);
      ctx.font = "400 26px Lexend";
      const topicos = (m.topicos || []).map((t) => quebrarLinhas(ctx, t, largura - 34));
      const altura = tituloLinhas.length * 40 + topicos.reduce((s, t) => s + t.length * 36, 0) + 28;
      pular(altura);
      const x = colunas[col];
      ctx.fillStyle = COR.verdeEsc; ctx.font = "600 30px Lexend";
      tituloLinhas.forEach((l) => { ctx.fillText(l, x, y + 30); y += 40; });
      ctx.fillStyle = COR.texto; ctx.font = "400 26px Lexend";
      topicos.forEach((linhas) => {
        ctx.fillStyle = COR.laranja; ctx.beginPath(); ctx.arc(x + 9, y + 18, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = COR.texto;
        linhas.forEach((l) => { ctx.fillText(l, x + 34, y + 27); y += 36; });
      });
      y += 28;
    }

    if (cfg.evento.cargaHoraria) {
      ctx.font = "600 28px Lexend"; ctx.fillStyle = COR.verdeEsc;
      ctx.fillText("Carga horária total: " + cfg.evento.cargaHoraria, 150, 1320);
    }
    rodapeCodigo(ctx, p._codigo);
    return c;
  }

  async function gerar(cfg, p, base = "") {
    await carregarFontes(base);
    const frente = await desenharFrente(cfg, p, base);
    const verso = await desenharVerso(cfg, p, base);
    return { frente, verso };
  }

  function baixarPdf(cfg, p, { frente, verso }) {
    const { jsPDF } = global.jspdf;
    const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
    pdf.addImage(frente.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 297, 210);
    pdf.addPage("a4", "landscape");
    pdf.addImage(verso.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 297, 210);
    pdf.setProperties({ title: `Certificado — ${p.nome}`, subject: cfg.evento.nome });
    const arq = (cfg.evento.nomeArquivo + "_" + p.nome).normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^\w-]+/g, "_");
    pdf.save(arq + ".pdf");
  }

  global.CertRender = { gerar, baixarPdf, preencher };
})(window);
