# Envio de certificados por e-mail (GitHub Actions)

Gera certificados em PDF a partir de uma planilha CSV e envia cada um por e-mail. Tudo roda no GitHub, sem servidor próprio.

> **Por que não GitHub Pages?** O Pages só hospeda páginas estáticas e não envia e-mails. Quem envia aqui é o **GitHub Actions**, uma máquina temporária que o GitHub liga quando você clica em "Run workflow".

---

## 1. Como o sistema foi desenvolvido

### Arquitetura

```
participantes.csv ──┐
config.yml ─────────┼──> scripts/enviar.py ──> PDF (WeasyPrint) ──> e-mail (SMTP)
templates/*.html ───┘            │
                                 └──> dados/enviados.csv (controle de duplicidade)
```

### Estrutura de arquivos

| Arquivo | Função |
|---|---|
| `config.yml` | Dados do evento (nome, carga horária, datas), assunto do e-mail e limites de envio |
| `dados/participantes.csv` | Lista de participantes: colunas obrigatórias `nome` e `email`; outras colunas são opcionais |
| `templates/modelos/<modelo>/` | Cada modelo de certificado: `certificado.html` (posição dos textos), `fundo.png` (arte) e fontes |
| `templates/email.html` | Texto do e-mail |
| `scripts/enviar.py` | Lê, valida, gera os PDFs e envia |
| `.github/workflows/enviar-certificados.yml` | Define o botão "Run workflow" e o ambiente de execução |
| `dados/enviados.csv` | Criado automaticamente: registro de quem já recebeu o certificado |

### Decisões de projeto (e por quê)

1. **HTML → PDF com WeasyPrint.** O certificado é editado em HTML/CSS, sem programa de design. As variáveis do Jinja2 (`{{ p.nome }}`, `{{ evento.nome }}`) são preenchidas para cada pessoa.
2. **Três modos de execução**, para não enviar nada por engano:
   - `simulacao`: só gera os PDFs, que você baixa para conferir;
   - `teste`: manda **um** e-mail para o endereço que você indicar;
   - `envio`: faz o envio real.
3. **Controle de duplicidade.** Cada envio bem-sucedido é gravado em `dados/enviados.csv` (por `evento.id` + e-mail) e enviado de volta ao repositório. Se a execução cair no meio, basta rodar de novo: ela continua de onde parou.
4. **Limite por execução e pausa entre e-mails.** O Gmail bloqueia contas que mandam muito e rápido demais. O padrão é 400 e-mails por execução, com 1,5 s de intervalo.
5. **Código de verificação.** Cada certificado tem um código de 10 caracteres, gerado a partir do evento e do e-mail. Ele aparece no PDF e no registro, e serve para confirmar se um certificado é autêntico.
6. **Validação do CSV.** Linhas sem nome, com e-mail inválido ou com e-mail repetido são ignoradas e aparecem como AVISO no resumo da execução.
7. **Segurança.** A senha SMTP fica em *GitHub Secrets*, nunca no código. Os campos do formulário entram por variável de ambiente, o que evita injeção de comandos. `concurrency` impede duas execuções ao mesmo tempo.

---

## 2. Instalação (uma vez)

### Passo 1 — Criar o repositório

1. No GitHub: **New repository** → nome, por exemplo `certificados`.
2. Marque **Private**. A planilha tem nomes e e-mails, que são dados pessoais (LGPD). **Não use repositório público.**
3. Envie os arquivos deste projeto. Pelo navegador: **Add file → Upload files** e arraste o conteúdo da pasta, incluindo a pasta `.github`. Pelo terminal:
   ```bash
   cd certificados-email
   git init && git add . && git commit -m "Sistema de certificados"
   git branch -M main
   git remote add origin https://github.com/SEU_USUARIO/certificados.git
   git push -u origin main
   ```
   > A pasta `.github` começa com ponto e fica oculta em alguns sistemas. Confirme no GitHub que `.github/workflows/enviar-certificados.yml` foi enviada.

### Passo 2 — Preparar a conta de e-mail

**Gmail** (o mais simples):
1. Ative a verificação em duas etapas: myaccount.google.com → Segurança.
2. Crie uma **senha de app**: myaccount.google.com/apppasswords → nome "certificados" → copie os 16 caracteres.
3. Recomendação: use uma conta só para isso, e não a pessoal.

**Outros provedores:**

| Provedor | SMTP_HOST | SMTP_PORT |
|---|---|---|
| Gmail / Google Workspace | smtp.gmail.com | 587 |
| Outlook / Microsoft 365 | smtp.office365.com | 587 |
| Brevo (300/dia grátis) | smtp-relay.brevo.com | 587 |
| E-mail institucional | consulte a TI | 587 ou 465 |

> E-mail institucional (gov.br, por exemplo): muitas vezes o SMTP externo é bloqueado. Confirme com a TI antes.

### Passo 3 — Cadastrar os secrets

No repositório: **Settings → Secrets and variables → Actions → New repository secret**. Crie:

| Nome | Valor (exemplo) |
|---|---|
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `587` |
| `SMTP_USER` | `certificados.evento@gmail.com` |
| `SMTP_PASS` | a senha de app de 16 caracteres |
| `SMTP_FROM` | (opcional) endereço do remetente, se for diferente do usuário |

### Passo 4 — Liberar escrita para o Actions

**Settings → Actions → General → Workflow permissions** → marque **Read and write permissions** → Save. Sem isso, o registro `enviados.csv` não é salvo.

---

## 3. Uso (a cada evento)

### Passo 1 — Editar `config.yml`
Escolha o `modelo` e ajuste o `texto` do certificado (período, carga horária) e o `nome` do evento.
**Troque o `id` a cada evento novo.** É ele que separa os registros de envio.

### Passo 2 — Atualizar `dados/participantes.csv`
- Exporte do Excel ou do Google Sheets como **CSV UTF-8**. Separador `;` ou `,`, os dois funcionam.
- Colunas obrigatórias: `nome` e `email` (o modelo SUAS também usa `estado`). Colunas extras podem ser usadas no texto como `{{ p.coluna }}`.
- Confira a grafia dos nomes. Ela sai exatamente como está na planilha.

### Passo 3 — Simular
**Actions → Enviar certificados → Run workflow** → modo `simulacao` → Run.
Ao terminar, abra a execução, baixe o artefato `certificados-simulacao` (ZIP com os PDFs) e confira alguns.

### Passo 4 — Testar o e-mail
Run workflow → modo `teste` → em "E-mail que recebe o teste", coloque o seu → Run.
Veja se chegou, se o anexo abre e se não caiu no spam.

### Passo 5 — Enviar
Run workflow → modo `envio` → Run.
- O resumo da execução mostra quantos foram enviados, além de avisos e falhas.
- Se houver mais participantes que o limite, rode de novo no dia seguinte. Quem já recebeu é pulado.
- Para **reenviar** a alguém, apague a linha da pessoa em `dados/enviados.csv` e rode de novo.

### Modelos de certificado (reutilizáveis)
Cada modelo fica em `templates/modelos/<nome>/`. O evento escolhe qual usar em `config.yml` → `modelo:`.

- `suas-primeira-infancia`: arte da Capacitação Nacional Primeira Infância no SUAS. O `fundo.png` é a arte original **sem** o texto do evento; nome e texto vêm da planilha e do `config.yml`. O original está guardado em `modelo-original.png`.
- `simples`: modelo genérico, sem imagem.

**Para reutilizar em outro evento com a mesma arte:** troque só `id`, `texto` e `nome` no `config.yml`.

**Para criar um modelo novo:** copie a pasta `suas-primeira-infancia`, renomeie, troque o `fundo.png` por uma arte A4 paisagem **sem os textos variáveis** (exporte do Canva sem nome e sem texto do evento) e ajuste as posições (`top`, `left`, em mm) no `certificado.html`.

**Assinatura:** coloque `assinatura.png` (fundo transparente) na pasta do modelo e preencha `assinatura_imagem: assinatura.png` e `responsavel:` no `config.yml`.

**Estado:** a coluna `estado` aceita nome ou sigla. `{{ p.estado | do_estado }}` escreve "do Estado da Bahia", "do Estado de Goiás", "do Distrito Federal".

### Rodar no seu computador (opcional)
```bash
pip install -r requirements.txt   # no Windows o WeasyPrint precisa do GTK; use WSL ou rode só no GitHub
python scripts/enviar.py --modo simulacao
```

---

## 4. Limitações

- **Cota de envio:** Gmail pessoal ≈ 500/dia; Workspace ≈ 2.000/dia. Para eventos maiores, use Brevo, Amazon SES ou similar (só mudam os secrets).
- **Spam:** um Gmail novo enviando muitos anexos pode cair no spam. Teste antes e, se possível, use um domínio próprio com SPF/DKIM.
- **Execução manual:** nada é disparado sozinho. Cada envio exige clicar em "Run workflow".
- **Verificação pública** do código ainda não está implementada. Ver próximos passos.

## 5. Próximos passos possíveis
- Página de validação no GitHub Pages: a pessoa digita o código e vê se o certificado é válido. Publique apenas código + nome + evento, nunca e-mails.
- Ler os participantes direto de uma planilha Google (Google Forms → Sheets).
- Vários modelos de certificado (participante, palestrante, organizador) escolhidos por uma coluna `tipo`.
