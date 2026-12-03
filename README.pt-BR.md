# Start Tab

<p align="right">🇧🇷 Português · <a href="README.md">🇺🇸 English</a></p>

**Sua nova aba, organizada do seu jeito.**

Start Tab é uma página de nova aba para o navegador onde você cria as suas próprias categorias (Estudos, Trabalho, Lazer, o que fizer sentido) e guarda os links que usa dentro de cada uma. Nada vem pronto: a página começa limpa e vira o que você precisar.

<p align="center">
  <img src="docs/screenshots/vidro-escuro.jpg" width="49%" alt="Estilo Vidro no tema escuro" />
  <img src="docs/screenshots/vidro-claro.jpg" width="49%" alt="Estilo Vidro no tema claro" />
</p>

> 💡 **Ideia original de [@SrSmithsm](https://github.com/SrSmithsm).**
> O projeto nasceu de uma dor pessoal: os favoritos do navegador viravam uma bagunça de links e pastas espalhadas.
> O código foi escrito com o **[Claude Code](https://claude.com/claude-code)** (Anthropic), seguindo as ideias, a direção e as decisões de design do autor.

---

## Por que existe

Barras de favoritos crescem até ninguém mais achar nada. O Start Tab troca isso por uma tela calma com as suas categorias. Um clique abre a categoria, outro abre o site. E dá para digitar o nome de um link na pesquisa e ir direto para ele.

## Recursos

### Organização
- **Categorias e links seus.** Crie, edite, arraste para reordenar e remova com "Desfazer".
- **Ícones próprios** (28 ícones desenhados para o projeto), 11 cores e a opção de usar **uma imagem sua** como ícone ou como **fundo do card**.
- **Ícones dos sites** carregados automaticamente. Quando um site não tem ícone, aparece uma inicial colorida.
- **Busca que também acha os seus links.** Digite "you", aperte ↓ e Enter abre o YouTube. Enter direto pesquisa na web (Brave, Google, DuckDuckGo ou Bing).
- **Atalhos de teclado:**
  - `/` foca a pesquisa;
  - `1` a `9` abrem as categorias;
  - `Esc` volta para a tela inicial.

### Aparência
- **4 estilos:**
  - **Vidro**, inspirado no Liquid Glass;
  - **Minimal**;
  - **Clássico**, o visual da primeira versão;
  - **Vibrante**.
- **3 temas:** Escuro, Claro e Papel (off-white).
- **Cor de destaque:** 8 cores prontas e até 3 cores personalizadas.
- **Direção da luz:** um mapa com uma bolinha arrastável define de onde vem a luz. Brilhos, bordas e sombras acompanham.
- **Fontes:** 6 opções para a saudação e 6 para o relógio e a data, entre elas uma pixelada retrô e uma digital de LED.
- **Papel de parede:** imagem ou vídeo, por arquivo ou link direto, com controles de escurecer e desfocar.
- **Foto de perfil:** junto à saudação ou discreta num canto da tela.
- **Opacidade do painel de configurações** ajustável.
- **Modo natalino** (1º de dezembro a 6 de janeiro): neve que acumula na página, uma pá para limpar e música de sinos.

<p align="center">
  <img src="docs/screenshots/papel-de-parede.jpg" width="49%" alt="Vidro sobre um papel de parede" />
  <img src="docs/screenshots/classico.jpg" width="49%" alt="Estilo Clássico" />
</p>

### Editor de layout
Em **Configurações → Layout → Editar layout**, cada parte da página inicial vira uma peça solta:
- **As peças:** foto, saudação, relógio e data, pesquisa e categorias.
- **Mover:** arraste qualquer peça para qualquer lugar. Linhas-guia aparecem quando ela se alinha com as bordas ou o centro de outra peça, ou com o meio da tela, e ela "gruda" no lugar.
- **Redimensionar:** use as bordas e os cantos.
- **Ajuste fino pelo teclado:**
  - setas movem (Shift move mais rápido);
  - `+` e `−` mudam o tamanho;
  - `[` e `]` mudam a largura.
- **Esconder:** o ícone de olho esconde o que você não usa.
- **Por estilo:** cada estilo guarda o seu layout. Se preferir, uma opção usa o mesmo layout em todos os estilos.

<p align="center"><img src="docs/screenshots/editor-layout.jpg" width="70%" alt="Editor de layout" /></p>

### Seus dados
- **Sem conta:** tudo fica no seu navegador. Não existe cadastro e não existe servidor.
- **Backup:** exportar e importar um arquivo JSON, que inclui categorias, links, imagens e preferências. O arquivo do papel de parede não entra.
- **Idiomas:** português e inglês.

## Instalação

### Como extensão (recomendado), no Brave, Chrome ou Edge
1. Baixe o projeto: **Code → Download ZIP** e descompacte, ou faça `git clone`.
2. Abra `brave://extensions` (ou `chrome://extensions`, ou `edge://extensions`).
3. Ligue o **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação** e escolha a pasta que tem o `manifest.json` **logo dentro dela**. O Windows costuma extrair em `start-tab-main\start-tab-main`: escolha a pasta de dentro, senão aparece "O arquivo de manifesto está faltando ou não pode ser lido".
5. Abra uma aba nova.

### Só para testar
Abra o `index.html` no navegador. Para rodar com um servidor local:

```bash
python -m http.server 5173
```

Depois acesse `http://localhost:5173`.

## Estrutura

```
index.html          a página inteira (início, categoria, diálogos, configurações)
manifest.json       transforma a pasta numa extensão de nova aba (Manifest V3)
css/style.css       base: temas, componentes, editor de layout
css/templates.css   os estilos Vidro, Clássico e Vibrante
js/i18n.js          todos os textos, em português e inglês
js/icons.js         ícones, cores das categorias e cores de destaque
js/store.js         os dados: um objeto só, salvo no navegador, pronto para ganhar sincronização
js/ui.js            diálogos, menus, avisos, ícones dos sites, arrastar e animações
js/layout.js        editor de layout e foto de perfil
js/wallpaper.js     papel de parede (imagem ou vídeo, guardado no IndexedDB)
js/background.js    partículas do fundo
js/christmas.js     modo natalino / Christmas mode
js/app.js           telas, rotas, pesquisa, configurações
icons/              ícones da extensão (gerados por tools/make_icons.py)
_locales/           nome e descrição da extensão em cada idioma
tools/build.py      gera o pacote dist/start-tab-<versão>.zip para as lojas
store/              textos, capturas e imagem promocional das lojas
```

Feito com HTML, CSS e JavaScript puro: sem frameworks, sem build e sem dependências.

## Privacidade
Política completa: [PRIVACY.md](PRIVACY.md).

- **Seus dados:** categorias, links e preferências ficam no armazenamento local do navegador.
- **Ícones dos sites:** vêm do serviço público de favicons do Google, que recebe só o domínio do site.
- **Fontes:** são carregadas do Google Fonts.

## Próximos passos
- Publicar nas lojas de extensões (Chrome Web Store, Edge e Firefox).
- Conta opcional com sincronização entre computadores.
- Importar os favoritos do navegador.
- Migrar para TypeScript com Vite.

## Apoie o projeto
O Start Tab é gratuito. Se ele te ajuda, considere apoiar: **[☕ ko-fi.com/srsmithsm](https://ko-fi.com/srsmithsm)**. O link também fica nas configurações do app.

## Licença
© 2026 SrSmithsm. Distribuído sob a **[PolyForm Noncommercial 1.0.0](LICENSE.md)**.

- ✅ **Pode:** usar, estudar, modificar e compartilhar para fins **pessoais, de estudo, pesquisa ou hobby**, e em escolas, ONGs e órgãos públicos.
- ❌ **Não pode:** usar para **fins comerciais**, como vender o Start Tab, cobrar por uma versão modificada ou usá-lo dentro de um produto pago.
- 💼 **No trabalho:** qualquer pessoa pode usar o Start Tab para si no emprego ou como freelancer. Vender, ou uma empresa instalar para a equipe, exige uma licença à parte. Veja a [permissão adicional](LICENSE.md#additional-permission-personal-use-at-work).
- 📌 **Ao compartilhar** o código ou uma versão modificada, mantenha o aviso de copyright e a licença.

Quer usar comercialmente? Fale com o autor pelo [GitHub](https://github.com/SrSmithsm).

---

<sub>Ideia, conceito e direção: <a href="https://github.com/SrSmithsm">@SrSmithsm</a> · Desenvolvido com <a href="https://claude.com/claude-code">Claude Code</a></sub>

