# Emissão de certificados (sistema estático)

O participante digita o nome, o sistema confere na base e gera o certificado em PDF (frente + verso) **no próprio navegador**. Não há servidor, banco de dados nem envio de e-mail.

```
Planilha (.xlsx/.csv) ──> admin/preparar-dados.html ──> dados.js (criptografado)
                                                             │
config.js (textos, verso) + assets/ (arte) ──> index.html <──┘ ──> PDF frente e verso
```

## Arquivos

| Arquivo | Para quê | Você edita? |
|---|---|---|
| `index.html` | Tela pública: digitar nome, ver prévia, baixar PDF | Não |
| `config.js` | Texto da frente, conteúdo programático do verso, carga horária | **Sim, a cada evento** |
| `dados.js` | Base de participantes **criptografada** | Gerado pela ferramenta; não edite à mão |
| `assets/fundo-frente.png` | Arte da frente, sem os textos variáveis (2000 × 1414 px) | Troque se mudar a arte |
| `admin/preparar-dados.html` | Transforma a planilha em `dados.js` | Não |
| `cert-core.js`, `cert-render.js`, `vendor/` | Funcionamento interno | Não |
| `wordpress-embed.html` | Trecho para colar no WordPress | Só o endereço |

> O `dados.js` do pacote é a base real da Capacitação Nacional SPSBD-GC (107 participantes, gerada em 15/12/2026).

## Segurança e privacidade

- A planilha **nunca** é publicada. A ferramenta de preparo roda no seu computador e gera só o `dados.js`.
- No `dados.js`, cada registro está cifrado com uma chave derivada do nome (PBKDF2 + AES-GCM). **Ninguém consegue listar os participantes** abrindo o arquivo.
- Limite: quem **já sabe** o nome de alguém consegue gerar o certificado dessa pessoa. Para evitar isso, escolha uma **conferência extra** na ferramenta (por exemplo, e-mail da inscrição). Aí o aluno precisa digitar nome + e-mail.
- Inclua no certificado só as colunas necessárias (ex.: estado). CPF e e-mail **não** precisam ir.

---

## Passo a passo

### 1. Gerar a base (a cada evento)
1. Abra `admin/preparar-dados.html` no navegador (dois cliques no arquivo).
2. Escolha a planilha. A primeira aba é usada, com os títulos na primeira linha.
3. Confira a coluna do **nome**. Se quiser mais segurança, escolha uma **conferência extra**.
4. Marque as colunas que aparecem no certificado (ex.: `Estado`).
5. Clique em **Gerar dados.js**. O arquivo é baixado e a tela mostra os avisos (nomes vazios, repetidos, homônimos).

### 2. Ajustar os textos
Abra `config.js` num editor de texto (Bloco de Notas, VS Code) e altere:
- `frente.texto`: use `{{estado|representante}}` ("representante do Estado da Bahia, ", ou nada se o estado estiver vazio) ou `{{estado|do_estado}}` para sair "do Estado da Bahia", "do Distrito Federal" etc. Outras colunas: `{{nome_da_coluna}}`, sem acento e em minúsculas, como a ferramenta mostra no fim.
- `verso.modulos`: lista de módulos `{ numero: 1, titulo: "..." }`. Opcional: `carga: "4h"`, `topicos: [...]`.
- `evento.cargaHoraria`: vazio = não aparece. A assinatura já está na arte da frente.

### 3. Testar no seu computador
Os navegadores bloqueiam parte do funcionamento ao abrir `index.html` com dois cliques. Use um servidor local:
```bash
cd certificados-web
python -m http.server 8000
```
Abra http://localhost:8000 e busque um nome da planilha.

### 4. Publicar (GitHub Pages)
1. Crie um repositório (pode ser **público**: não há dados abertos nele). Ex.: `certificados`.
2. Suba **todo o conteúdo** da pasta `certificados-web`, com o `dados.js` novo. **Não suba a planilha.**
3. **Settings → Pages → Branch: main / (root) → Save.**
4. Em 1 a 2 minutos o sistema fica em `https://SEU_USUARIO.github.io/certificados/`.

### 5. Colocar no WordPress
1. Edite a página e adicione um bloco **HTML personalizado**.
2. Cole o trecho da **Opção 1** de `wordpress-embed.html` (iframe), trocando o endereço.
3. Atualize a página e teste.

### Novo evento
Repita os passos 1 e 2 e, no GitHub, substitua `dados.js` e `config.js`. Para outra arte, troque `assets/fundo-frente.png`, que precisa estar **sem os textos variáveis**. Se o layout mudar, as posições estão em `cert-render.js`, função `desenharFrente`.

## Busca por nome: como funciona
O nome é comparado **sem acentos, sem diferença de maiúsculas e ignorando "de/da/do/dos/das/e"**. "joao pedro albuquerque lima cavalcanti" encontra "João Pedro de Albuquerque Lima Cavalcanti". O certificado sai com a grafia da **planilha**, não com a digitada. Abreviações ou nomes incompletos **não** são encontrados, de propósito.
