# CB Construtora · Ponto e Jornada

Controle de ponto da equipe de obra da CB Construtora (Península de Maraú – BA).

- **Tela da equipe** (`index.html`): o pedreiro abre o link no celular, escolhe a obra e o próprio nome e toca num botão grande: *Cheguei*, *Saí para o almoço*, *Voltei* ou *Fui embora*. A hora registrada é a hora do servidor, e não a do celular. O GPS registra onde a pessoa estava. Se estiver sem internet, o registro fica guardado no celular e é enviado sozinho depois.
- **Painel do gestor** (`gestor.html`): protegido por senha. Tem o ponto do dia, a folha de pagamento (diária, hora ou mensal, com horas extras de 50% e 100%, faltas e atrasos), os alertas de GPS, o cadastro de obras e equipe com envio do link pelo WhatsApp, e as regras de jornada e feriados.
- **Dados**: ficam numa planilha Google sua (abas Obras, Equipe, Pontos, Config e Registros). O site não guarda nenhum dado no GitHub.

Endereços depois de publicado:

- Equipe: `https://luaine-almeida.github.io/CB-Construtora/`
- Gestor: `https://luaine-almeida.github.io/CB-Construtora/gestor.html`

---

## Instalação (uma vez só, cerca de 15 minutos)

### 1. Criar a planilha e o script

1. Entre em [sheets.new](https://sheets.new) com a conta Google da construtora e dê o nome **CB Ponto** à planilha.
2. No menu, clique em **Extensões → Apps Script**.
3. Apague o que estiver escrito e cole todo o conteúdo do arquivo [`apps-script/Codigo.gs`](apps-script/Codigo.gs).
4. Na linha `const SENHA_GESTOR = 'troque-esta-senha';`, troque o texto entre aspas por uma senha sua. Essa é a senha do painel do gestor.
5. Clique no disquete para **Salvar**.
6. No menu de cima, escolha a função **configurar** e clique em **Executar**. O Google vai pedir autorização: clique em *Revisar permissões*, escolha sua conta e depois *Avançado → Acessar CB Ponto (não seguro)* → *Permitir*. Esse aviso aparece porque o script é seu e não foi publicado na loja do Google.
7. Volte para a planilha. As abas Obras, Equipe, Pontos, Config e Registros terão sido criadas, com 2 obras e 5 pessoas de exemplo.

### 2. Publicar o script como "App da Web"

1. No Apps Script, clique em **Implantar → Nova implantação**.
2. Na engrenagem ao lado de "Selecione o tipo", escolha **App da Web**.
3. Preencha:
   - **Executar como:** Eu
   - **Quem pode acessar:** Qualquer pessoa
4. Clique em **Implantar** e copie a **URL do app da Web**. Ela termina em `/exec`.

### 3. Ligar o site à planilha

1. Aqui no GitHub, abra o arquivo `config.js` e clique no lápis para editar.
2. Troque `COLE_AQUI_A_URL_DO_APPS_SCRIPT` pela URL copiada. Mantenha as aspas.
3. Clique em **Commit changes**.

### 4. Ligar o GitHub Pages

1. No repositório, vá em **Settings → Pages**.
2. Em *Build and deployment*, escolha **Deploy from a branch**, a branch **main** e a pasta **/ (root)**, e clique em **Save**.
3. Em 1 ou 2 minutos, o site estará no ar nos endereços acima.

---

## Uso no dia a dia

1. Abra o **gestor.html** e entre com a senha.
2. Em **Obras e equipe**:
   - Apague os exemplos e cadastre as obras reais. Em cada obra, toque em **Usar onde estou agora** quando estiver no canteiro, ou cole a localização do Google Maps. Para isso, segure o dedo no local no mapa e copie os números, por exemplo `-14.1234, -38.9876`. O raio padrão é de 300 m.
   - Cadastre as pessoas com o WhatsApp e toque em **Enviar link no WhatsApp**. Cada pessoa recebe um link pessoal que já abre com o nome dela.
3. Peça para cada um tocar no link e escolher **Adicionar à tela inicial** no navegador. Assim o link fica como um aplicativo, com o logo da CB.
4. Na **Folha**, confira os alertas de GPS e os registros sem saída antes de pagar. O botão **Copiar para planilha** leva a tabela para o Excel ou o Google Planilhas.

### Se mudar o script

Se você editar o `Codigo.gs` (por exemplo, para trocar a senha), vá em **Implantar → Gerenciar implantações → lápis → Versão: Nova versão → Implantar**. A URL continua a mesma.

### Observações

- O GPS é uma conferência, não um bloqueio. A pessoa sempre consegue registrar, e a folha mostra quem estava longe da obra ou sem localização.
- O cálculo segue as regras configuráveis na aba **Regras**: jornada de 44h, extras de 50% e 100%, e tolerância de 10 minutos. Confira com a contabilidade, porque a convenção coletiva da região pode prever valores diferentes.
- Para funcionários CLT, o ponto eletrônico tem exigências próprias (Portaria MTP 671/2021). Este sistema é um controle interno.
