# Textos para as lojas

Tudo o que as lojas pedem, pronto para copiar e colar.
As imagens estão em `store/screenshots/` (1280×800) e `store/promo-440x280.png`.
O pacote para enviar sai de `python tools/build.py` → `dist/start-tab-<versão>.zip`.

---

## Nome
Start Tab

## Descrição curta (já está no manifest, até 132 caracteres)
- **EN:** Your new tab, organized your way: your own categories, your links, styles and a free layout.
- **PT:** Sua nova aba organizada do seu jeito: categorias suas, seus links, estilos e layout livre.

## Categoria
- Chrome Web Store: **Productivity → Workflow & Planning** (ou **Tools**)
- Edge: **Productivity**
- Firefox: **Tabs**

## Idioma principal
English (adicione Português (Brasil) como segundo idioma, com a descrição abaixo)

---

## Descrição completa — English

Start Tab turns every new tab into a calm, organized home for the links you actually use.

Create your own categories (Studies, Work, Fun, anything) and keep your links inside each one. Nothing comes preset: the page starts empty and becomes whatever you need.

ORGANIZE
• Your own categories and links: create, edit, drag to reorder, delete with Undo
• 28 hand-drawn icons, 11 colors, or your own image as the icon or card background
• Site icons load automatically
• Search that also finds your links: type a few letters and press Enter
• Keyboard shortcuts: / to search, 1–9 to open categories, Esc to go home

MAKE IT YOURS
• 4 styles: Glass, Minimal, Classic and Vibrant
• Dark, Light and Paper themes
• Accent colors and up to 3 custom colors
• Draggable light direction: highlights and shadows follow it
• Fonts for the greeting and the clock
• Image or video wallpaper, with dim and blur
• Profile photo
• Layout editor: move, resize and hide every piece of the page

PRIVATE BY DESIGN
• No account, no server, no tracking
• Everything stays in your browser
• Backup and restore with a JSON file
• No browser permissions required

Available in English and Portuguese.

---

## Descrição completa — Português (Brasil)

O Start Tab transforma cada nova aba num lugar calmo e organizado para os links que você realmente usa.

Crie as suas próprias categorias (Estudos, Trabalho, Lazer, o que quiser) e guarde os links dentro de cada uma. Nada vem pronto: a página começa limpa e vira o que você precisar.

ORGANIZE
• Categorias e links seus: crie, edite, arraste para reordenar e remova com "Desfazer"
• 28 ícones desenhados para o projeto, 11 cores, ou uma imagem sua como ícone ou fundo do card
• Ícones dos sites carregados automaticamente
• Pesquisa que também acha os seus links: digite algumas letras e aperte Enter
• Atalhos: / pesquisa, 1 a 9 abrem categorias, Esc volta ao início

DO SEU JEITO
• 4 estilos: Vidro, Minimal, Clássico e Vibrante
• Temas Escuro, Claro e Papel
• Cores de destaque e até 3 cores personalizadas
• Direção da luz arrastável: brilhos e sombras acompanham
• Fontes para a saudação e para o relógio
• Papel de parede com imagem ou vídeo, com escurecer e desfocar
• Foto de perfil
• Editor de layout: mova, redimensione e esconda cada parte da página

PRIVADO DE VERDADE
• Sem conta, sem servidor, sem rastreamento
• Tudo fica no seu navegador
• Backup e restauração por arquivo JSON
• Não pede nenhuma permissão do navegador

Disponível em português e inglês.

---

## Aba "Privacy practices" (Chrome Web Store)

**Single purpose (propósito único):**
> Start Tab replaces the browser's new tab page with a personal dashboard where the user organizes their own links into categories.

**Permission justification:** nenhuma permissão é pedida, então não há o que justificar.

**Are you using remote code?** → **No, I am not using remote code.**
(As fontes do Google Fonts são CSS e fontes, não código JavaScript.)

**Data usage:** não marque nenhum tipo de dado. Depois marque as três declarações:
- I do not sell or transfer user data to third parties, outside of the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

**Privacy policy URL:**
https://github.com/SrSmithsm/start-tab/blob/main/PRIVACY.md

## Links
- **Homepage / site:** https://github.com/SrSmithsm/start-tab
- **Support:** https://github.com/SrSmithsm/start-tab/issues

---

## Firefox (addons.mozilla.org)
- O manifest já tem o ID `start-tab@srsmithsm` e declara que não coleta dados.
- O Firefox pode pedir o **código-fonte**: não precisa, porque o código enviado não é minificado nem gerado por build. Se perguntar, responda **No**.
- Licença na AMO: escolha **"All Rights Reserved"** ou **"Custom License"** e cole o link do LICENSE.md (a AMO não lista a PolyForm).

## Edge (Microsoft Partner Center)
- Use o mesmo ZIP do Chrome.
- Política de privacidade: o mesmo link acima.
