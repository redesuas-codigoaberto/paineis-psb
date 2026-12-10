#!/usr/bin/env python3
"""Gera certificados em PDF e envia por e-mail (SMTP).

Modos:
  simulacao  gera os PDFs em saida/ e não envia nada
  teste      envia UM certificado (do primeiro participante) para --email-teste
  envio      envia para todos que ainda não constam no registro de envios

Variáveis de ambiente (no GitHub: Settings > Secrets and variables > Actions):
  SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM (opcional; padrão = SMTP_USER)
"""
import argparse
import csv
import hashlib
import os
import re
import smtplib
import ssl
import sys
import time
from datetime import datetime, timezone
from email.message import EmailMessage
from email.utils import formataddr, make_msgid
from pathlib import Path

import yaml
from jinja2 import Environment, FileSystemLoader, StrictUndefined
from weasyprint import HTML

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / "saida"
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def carregar_config():
    with open(RAIZ / "config.yml", encoding="utf-8") as f:
        return yaml.safe_load(f)


def ler_csv(caminho):
    texto = Path(caminho).read_text(encoding="utf-8-sig")
    dialeto = csv.Sniffer().sniff(texto.splitlines()[0], delimiters=";,\t")
    linhas = list(csv.DictReader(texto.splitlines(), dialect=dialeto))
    return [{(k or "").strip().lower(): (v or "").strip() for k, v in l.items()} for l in linhas]


def carregar_participantes(caminho):
    vistos, validos, problemas = set(), [], []
    for i, p in enumerate(ler_csv(caminho), start=2):
        p["email"] = p.get("email", "").lower()
        if not p.get("nome"):
            problemas.append(f"linha {i}: nome vazio")
        elif not EMAIL_RE.match(p["email"]):
            problemas.append(f"linha {i}: e-mail inválido ({p['email'] or 'vazio'})")
        elif p["email"] in vistos:
            problemas.append(f"linha {i}: e-mail duplicado ({p['email']}) — ignorado")
        else:
            vistos.add(p["email"])
            validos.append(p)
    return validos, problemas


def ja_enviados(caminho, evento_id):
    if not Path(caminho).exists():
        return set()
    return {r["email"] for r in ler_csv(caminho) if r.get("evento_id") == evento_id}


def registrar_envio(caminho, evento_id, p, codigo):
    caminho = Path(caminho)
    novo = not caminho.exists() or caminho.stat().st_size == 0
    with open(caminho, "a", encoding="utf-8", newline="") as f:
        w = csv.writer(f, delimiter=";")
        if novo:
            w.writerow(["evento_id", "email", "nome", "codigo", "enviado_em_utc"])
        w.writerow([evento_id, p["email"], p["nome"], codigo,
                    datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")])


def codigo_verificacao(evento_id, email):
    return hashlib.sha256(f"{evento_id}|{email}".encode()).hexdigest()[:10].upper()


def nome_arquivo(nome):
    base = re.sub(r"[^\w\s-]", "", nome, flags=re.UNICODE).strip()
    return re.sub(r"\s+", "_", base) or "certificado"


UFS = {
    "AC": ("do", "Acre"), "AL": ("de", "Alagoas"), "AP": ("do", "Amapá"), "AM": ("do", "Amazonas"),
    "BA": ("da", "Bahia"), "CE": ("do", "Ceará"), "ES": ("do", "Espírito Santo"),
    "GO": ("de", "Goiás"), "MA": ("do", "Maranhão"), "MT": ("de", "Mato Grosso"),
    "MS": ("de", "Mato Grosso do Sul"), "MG": ("de", "Minas Gerais"), "PA": ("do", "Pará"),
    "PB": ("da", "Paraíba"), "PR": ("do", "Paraná"), "PE": ("de", "Pernambuco"),
    "PI": ("do", "Piauí"), "RJ": ("do", "Rio de Janeiro"), "RN": ("do", "Rio Grande do Norte"),
    "RS": ("do", "Rio Grande do Sul"), "RO": ("de", "Rondônia"), "RR": ("de", "Roraima"),
    "SC": ("de", "Santa Catarina"), "SP": ("de", "São Paulo"), "SE": ("de", "Sergipe"),
    "TO": ("do", "Tocantins"), "DF": ("do", "Distrito Federal"),
}
_POR_NOME = {nome.lower(): uf for uf, (_, nome) in UFS.items()}


def do_estado(valor):
    """'RN' ou 'Rio Grande do Norte' -> 'do Estado do Rio Grande do Norte'; DF -> 'do Distrito Federal'."""
    v = (valor or "").strip()
    uf = v.upper() if v.upper() in UFS else _POR_NOME.get(v.lower())
    if not uf:
        return f"do Estado de {v}"  # valor desconhecido: mantém como veio
    prep, nome = UFS[uf]
    return f"do {nome}" if uf == "DF" else f"do Estado {prep} {nome}"


def pasta_modelo(cfg):
    pasta = RAIZ / "templates" / "modelos" / cfg["evento"].get("modelo", "simples")
    if not (pasta / "certificado.html").exists():
        sys.exit(f"ERRO: modelo não encontrado: {pasta}/certificado.html")
    return pasta


def gerar_pdf(cfg, p, codigo):
    pasta = pasta_modelo(cfg)
    env = Environment(loader=FileSystemLoader(pasta), undefined=StrictUndefined, autoescape=True)
    env.filters["do_estado"] = do_estado
    ev = cfg["evento"]
    texto = env.from_string(ev.get("texto", "")).render(p=p, evento=ev)
    html = env.get_template("certificado.html").render(p=p, evento=ev, codigo=codigo, texto=texto)
    destino = SAIDA / f"Certificado_{nome_arquivo(p['nome'])}_{codigo}.pdf"
    HTML(string=html, base_url=str(pasta) + "/").write_pdf(destino)
    return destino


def montar_email(env, cfg, p, codigo, pdf, remetente, destinatario):
    ev = cfg["evento"]
    msg = EmailMessage()
    msg["Subject"] = cfg["email"]["assunto"].format(evento_nome=ev["nome"])
    msg["From"] = formataddr((cfg["email"]["remetente_nome"], remetente))
    msg["To"] = formataddr((p["nome"], destinatario))
    msg["Message-ID"] = make_msgid(domain=remetente.split("@")[-1])
    if cfg["email"].get("responder_para"):
        msg["Reply-To"] = cfg["email"]["responder_para"]
    corpo = env.get_template(Path(cfg["arquivos"]["template_email"]).name).render(
        p=p, evento=ev, codigo=codigo, primeiro_nome=p["nome"].split()[0])
    msg.set_content(re.sub(r"<[^>]+>", "", corpo))  # versão texto simples
    msg.add_alternative(corpo, subtype="html")
    msg.add_attachment(pdf.read_bytes(), maintype="application", subtype="pdf", filename=pdf.name)
    return msg


def conectar_smtp():
    faltando = [v for v in ("SMTP_HOST", "SMTP_USER", "SMTP_PASS") if not os.environ.get(v)]
    if faltando:
        sys.exit(f"ERRO: configure os secrets {', '.join(faltando)}")
    host, porta = os.environ["SMTP_HOST"], int(os.environ.get("SMTP_PORT", "587"))
    ctx = ssl.create_default_context()
    if porta == 465:
        s = smtplib.SMTP_SSL(host, porta, context=ctx, timeout=60)
    else:
        s = smtplib.SMTP(host, porta, timeout=60)
        s.starttls(context=ctx)
    s.login(os.environ["SMTP_USER"], os.environ["SMTP_PASS"])
    return s


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--modo", choices=["simulacao", "teste", "envio"], default="simulacao")
    ap.add_argument("--email-teste", default="")
    ap.add_argument("--limite", type=int, default=0, help="0 = usar config.yml")
    a = ap.parse_args()

    cfg = carregar_config()
    ev_id = cfg["evento"]["id"]
    arq = {k: RAIZ / v for k, v in cfg["arquivos"].items()}
    SAIDA.mkdir(exist_ok=True)
    env = Environment(loader=FileSystemLoader(RAIZ / "templates"),
                      undefined=StrictUndefined, autoescape=True)

    participantes, problemas = carregar_participantes(arq["participantes"])
    for pr in problemas:
        print(f"AVISO {pr}")
    enviados = ja_enviados(arq["registro_envios"], ev_id)
    pendentes = [p for p in participantes if p["email"] not in enviados]
    print(f"Evento: {ev_id} | válidos: {len(participantes)} | já enviados: "
          f"{len(participantes) - len(pendentes)} | pendentes: {len(pendentes)}")

    if a.modo == "teste":
        if not EMAIL_RE.match(a.email_teste):
            sys.exit("ERRO: informe um --email-teste válido")
        pendentes = participantes[:1]
    limite = a.limite or cfg["envio"]["limite_por_execucao"]
    lote = pendentes[:limite]
    if len(pendentes) > len(lote):
        print(f"Limite de {limite} por execução: {len(pendentes) - len(lote)} ficam para a próxima.")

    smtp = None
    remetente = os.environ.get("SMTP_FROM") or os.environ.get("SMTP_USER", "")
    if a.modo != "simulacao":
        smtp = conectar_smtp()

    ok, falhas = 0, []
    for n, p in enumerate(lote, 1):
        codigo = codigo_verificacao(ev_id, p["email"])
        try:
            pdf = gerar_pdf(cfg, p, codigo)
            if a.modo == "simulacao":
                print(f"[{n}/{len(lote)}] PDF gerado: {pdf.name}")
                ok += 1
                continue
            dest = a.email_teste if a.modo == "teste" else p["email"]
            msg = montar_email(env, cfg, p, codigo, pdf, remetente, dest)
            try:
                smtp.send_message(msg)
            except smtplib.SMTPServerDisconnected:
                smtp = conectar_smtp()
                smtp.send_message(msg)
            if a.modo == "envio":
                registrar_envio(arq["registro_envios"], ev_id, p, codigo)
            print(f"[{n}/{len(lote)}] enviado para {dest}")
            ok += 1
            time.sleep(cfg["envio"]["pausa_segundos"])
        except Exception as e:  # registra e segue para o próximo
            falhas.append((p["email"], str(e)))
            print(f"[{n}/{len(lote)}] FALHA {p['email']}: {e}")

    if smtp:
        smtp.quit()
    if falhas:
        with open(SAIDA / "falhas.csv", "w", encoding="utf-8", newline="") as f:
            w = csv.writer(f, delimiter=";")
            w.writerow(["email", "erro"])
            w.writerows(falhas)

    resumo = f"Modo {a.modo}: {ok} ok, {len(falhas)} falhas."
    print(resumo)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write(f"### Certificados — {ev_id}\n\n{resumo}\n\n"
                    + "".join(f"- AVISO {x}\n" for x in problemas)
                    + "".join(f"- FALHA {e}: {m}\n" for e, m in falhas))
    sys.exit(1 if falhas and ok == 0 else 0)


if __name__ == "__main__":
    main()
