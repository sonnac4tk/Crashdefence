# 🔩 CrashDefence

Tower defense para **Android** em estilo desenho animado: o Vovô Zé mora num **ferro-velho** e uma praga de
**bichos comedores de ferro** quer jantar o barraco dele. Monte **armas feitas de sucata** no caminho e não deixe
nenhum bicho chegar!

## Como funciona

- **210 fases** em **21 mundos** (Ferro-Velho do Vovô, Lixão Eletrônico, Cemitério de Carros, Desmanche…),
  com dificuldade crescente. As 10 primeiras são feitas à mão; as outras 200 são geradas com caminhos próprios,
  cores próprias e cada vez mais bichos e rotas.
- **A cada 10 fases tem um CHEFÃO** (e uma prévia na fase 5): Tatuzão Engole-Calota, Dona Ferrugem, Lagarta
  Esteira (chama baratas), Escorpião Alicate (desliga armas), Morcegão Sucateiro (voa), Besourão Blindado
  (escudo), Cupinzilla (explode em filhotes) e Rei-Rato Ratazana (se cura).
- **Loja do Vovô** (paga com moedas 🪙 que vêm dos pontos): **poderes especiais** usados na barra embaixo do mapa
  (Chuva de Sucata, Congelador Geral, Turbo nas Armas, Totó o Cachorro Bravo, Ímã de Parafusos, Conserto do
  Barraco, Saco de Parafusos), **extras** (Segunda Chance, Kit Inicial, Caixa de Engrenagens) e **melhorias
  permanentes** (dano, velocidade, alcance, parafusos iniciais e vida do barraco).
- **Até 5 contas (jogos salvos)** no mesmo aparelho: botão 👤 no canto do menu para criar, trocar, renomear ou
  apagar. Cada conta tem suas fases, estrelas, moedas, poderes, melhorias e ranking (o save antigo vira a conta 1).
- **Ranking de pontuação**: cada fase dá pontos (bichos, vida que sobrou, estrelas, ondas chamadas antes). O ranking
  mostra a pontuação total, as melhores partidas, o recorde de cada fase e a disputa **entre as contas** do aparelho. Ele fica salvo no aparelho
  (um ranking online entre jogadores precisaria de um servidor).
- **20 armas de sucata**, liberadas aos poucos, e **cada uma melhora até o nível 10**.
  No nível 5 ganha um **poder especial** e no nível 10 vira **LENDÁRIA** (base de ouro e +25% de dano).
  A aparência muda com o nível: palete de madeira → pneu → tambor → ouro.
- **Tudo no cenário quebra**: geladeiras, Fuscas, pneus, sofás, TVs de tubo… Pague uns parafusos, desça a marreta e
  abra espaço para mais armas. Às vezes tem prêmio escondido (e os barris de óleo explodem nos bichos).
- **20 bichos**: Cupim Lateiro, Traça Turbo, Lesma Ferrugenta, Barata Parafuseira, Mosquito Magnético (voa),
  Rato Roedor-de-Cano, Gafanhoto Saltador (pula), Besouro Rolamento (blindado), Minhoca Ímã (se enterra),
  Caramujo Remendão (cura os outros), Cupim-Mamãe (solta filhotes), Mariposa Blindada (voa) e os chefões.
- Cada fase vale até **3 estrelas** (3★ = nenhuma mordida no barraco). Estrelas viram **engrenagens** para a
  **Oficina do Vovô** (melhorias permanentes) e o **Almanaque** mostra todas as armas e bichos.
- Mira de cada arma (primeiro, último, mais forte, mais perto), velocidade 1x/2x/3x e "chamar onda antes" com bônus.

## As 20 armas

| # | Arma | Fase | O que faz |
|---|---|---|---|
| 1 | Estilingue de Câmbio | 1 | Tiro simples, chão e ar |
| 2 | Canhão de Lata | 1 | Explosão em área (só chão) |
| 3 | Metralhadora de Parafuso | 1 | Muito rápida |
| 4 | Ventilador Furacão | 2 | Empurra os bichos para trás |
| 5 | Ferro de Passar Lança-Chamas | 2 | Fogo que continua queimando |
| 6 | Geladeira Congelante | 3 | Deixa tudo lento em volta |
| 7 | Bobina de Liquidificador | 3 | Raio que pula entre bichos |
| 8 | Catapulta de Privada | 4 | Arremesso com explosão grande |
| 9 | Arpão de Guarda-chuva | 4 | Atravessa a fila inteira |
| 10 | Ímã de Ferro-Velho | 5 | Fragiliza, deixa lento e derruba voadores |
| 11 | Lança-Pneu | 5 | Pneu que rola pelo caminho atropelando |
| 12 | Micro-ondas Sniper | 6 | Tiro longo no bicho mais forte |
| 13 | Panela de Pressão Bomba | 6 | Explosão enorme |
| 14 | Serra de Bicicleta | 7 | Vai e volta cortando |
| 15 | Torradeira Antiaérea | 7 | Dano dobrado em voadores |
| 16 | Aspirador Sugador | 8 | Dano em volta e +50% parafusos |
| 17 | Chuveiro Elétrico | 8 | Choque em área que paralisa |
| 18 | Farol de Fusca Laser | 9 | Raio contínuo que esquenta |
| 19 | Robozão Sucateiro | 9 | Soco duplo com explosão |
| 20 | Bazuca de Botijão | 10 | Foguete teleguiado |

## Controles

- Toque num espaço vazio → escolha a arma → **CONSTRUIR** (ou toque duas vezes).
- Toque numa arma → **MELHORAR**, mudar a mira ou vender.
- Toque no cenário → **QUEBRAR**.
- No computador: `Espaço` chama a onda, `1`/`2`/`3` muda a velocidade, `U` melhora a arma escolhida e `Esc` pausa.

## Estrutura do projeto

```
app/src/main/java/com/crashdefence/game/MainActivity.kt  # app Android (WebView em tela cheia)
app/src/main/java/com/crashdefence/game/Updater.kt       # procura versão nova e atualiza
app/src/main/java/com/crashdefence/game/WebBundle.kt     # atualização leve (só o jogo, sem reinstalar)
app/src/main/assets/www/                                 # o jogo (HTML5 Canvas + JavaScript)
  js/data.js    # armas, bichos, cenário, fases (10 à mão + 200 geradas), ondas, Oficina e Loja
  js/game.js    # regras (sem desenho: dá para simular as fases sem tela)
  js/art.js     # toda a arte cartoon, desenhada no código
  js/render.js  # desenho do mapa, armas, bichos e efeitos
  js/audio.js   # sons e músicas
  js/save.js    # progresso salvo
  js/main.js    # telas, painel lateral, controles e laço principal
```

Sons e músicas CC0: Kenney e "Apple Cider Juiced!" (Zane Little) — veja `audio/CREDITOS.txt`. Fonte Fredoka (OFL).

## Baixar / atualizar

Igual aos jogos anteriores: o **GitHub Actions** (`.github/workflows/android.yml`) compila o APK a cada push e
publica na branch **`main`** os arquivos `crashdefence.apk`, `www.zip` e `version.json`.

- Download direto: `https://github.com/sonnac4tk/Crashdefence/raw/main/crashdefence.apk`
- O app confere o `version.json` ao abrir (e ao voltar para o jogo) e oferece a atualização.
  Se só o jogo mudou, baixa um pacote leve e aplica **sem reinstalar**; se a parte Android mudou, baixa o APK.
- Todas as versões são assinadas com a mesma chave (`app/crashdefence-release.jks`), então instalam por cima.

## Testar no navegador

```bash
cd app/src/main/assets/www && python3 -m http.server 8000
# abra http://localhost:8000
```
