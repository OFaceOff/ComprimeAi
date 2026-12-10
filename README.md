# 🔧 ComprimeAi

### Compressor e Redutor de Arquivos com Foco em Privacidade

O **ComprimeAi** é uma aplicação web leve e responsiva desenvolvida para reduzir o tamanho de **fotos, vídeos, áudios e arquivos de texto** com precisão cirúrgica. Ao contrário de compressores convencionais, o ComprimeAi permite que o usuário defina o **tamanho exato desejado** (em KB ou MB).

O grande diferencial tecnológico deste projeto é o processamento **100% Client-Side (no navegador)**. Nenhum arquivo é enviado para servidores externos, garantindo **privacidade absoluta** e economia de banda. Mesmo a compressão de vídeo e áudio, que normalmente exigiria um servidor, roda inteiramente no navegador via WebAssembly.

---

## ✨ Funcionalidades Principais

### 🔒 Privacidade Total
Processamento de arquivos local via **HTML5 Canvas API**, **WebAssembly (FFmpeg.wasm)** e **CompressionStream API**. Nenhuma requisição de rede contendo dados do usuário é realizada (apenas o motor de conversão de vídeo/áudio é baixado de uma CDN pública na primeira utilização).

### 🎯 Compressão por Alvo (Target Size)
Algoritmo de busca binária (fotos) ou cálculo direto de bitrate (vídeos/áudios) para encontrar a melhor qualidade que atinja o peso exato especificado.

### 🖼️ Fotos
Compressão de JPG, PNG e WEBP via Canvas. Imagens PNG/WEBP com transparência são recomprimidas em WEBP com perdas, preservando o canal alfa sempre que o navegador suportar; caso contrário, a saída é JPEG.

### 🎬 Vídeos e 🎵 Áudios
Compressão via **FFmpeg.wasm**, carregado sob demanda (apenas quando essas abas são usadas, para manter o restante do site leve). O bitrate de saída é calculado a partir da duração do arquivo e do tamanho alvo. Vídeos são convertidos para MP4 (H.264 + AAC) e áudios para MP3.

### 📄 Textos
Compressão real via **gzip** (API nativa `CompressionStream`, sem bibliotecas externas). O resultado é baixado como `.gz`, compatível com qualquer descompactador (7-Zip, WinRAR, gunzip...).

### 🛡️ Smart Padding
Se a compressão natural máxima ainda resultar em um arquivo menor que o peso exigido pelo usuário, o script preenche o final do arquivo com bytes inativos sem corromper o conteúdo — válido para fotos, vídeos, áudios e textos.

---

## 🚀 Tecnologias Utilizadas

| Categoria | Tecnologia |
|------------|------------|
| Frontend Core | HTML5, CSS3, Vanilla JavaScript (ES6+) |
| Estilização | Tailwind CSS (via CDN) |
| Processamento de Imagem | CanvasRenderingContext2D e Blob API |
| Processamento de Vídeo/Áudio | FFmpeg.wasm (`@ffmpeg/ffmpeg` + `@ffmpeg/core`, via CDN, carregado sob demanda) |
| Processamento de Texto | CompressionStream API (gzip nativo do navegador) |
| Ícones | Lucide Icons |

---

## 🛠️ Como Rodar o Projeto Localmente

### Clone o repositório

```bash
git clone https://github.com/OFaceOff/ComprimeAi.git
```

### Acesse a pasta do projeto

```bash
cd comprimeai
```

### Execute

Abra o arquivo `index.html` em qualquer navegador moderno.
Opcionalmente, utilize o Live Server do VS Code.

> **Nota:** as abas de Vídeos e Áudios baixam o motor FFmpeg.wasm (alguns megabytes) na primeira vez que um arquivo é processado. Isso exige conexão com a internet nesse momento específico, mesmo que o processamento em si seja local.

---

## 🧠 Como o Algoritmo de Compressão Funciona?

### Fotos
1. A imagem é renderizada em um elemento `<canvas>`.
2. Um algoritmo de Busca Binária ajusta a qualidade entre `0.0` e `1.0`, testando `canvas.toDataURL('image/jpeg' ou 'image/webp', qualidade)`.
3. O arquivo mais próximo do tamanho desejado é selecionado e convertido em `Blob`.

### Vídeos e Áudios
1. A duração do arquivo é obtida via elementos `<video>`/`<audio>` nativos.
2. O bitrate necessário é calculado a partir de `tamanho alvo × 8 ÷ duração`.
3. O FFmpeg.wasm transcodifica o arquivo nesse bitrate (MP4/H.264+AAC para vídeo, MP3 para áudio).

### Textos
1. O arquivo é comprimido com `CompressionStream('gzip')`.
2. Se o tamanho alvo for maior que o resultado comprimido, bytes de preenchimento são adicionados até o tamanho exato (Smart Padding).

Em todos os casos, o resultado é convertido em um `Blob`, um link temporário é criado com `URL.createObjectURL(blob)` e o download é realizado diretamente pelo navegador.

---
## 📄 Licença

Distribuído sob a licença **MIT**.
Consulte o arquivo `LICENSE` para mais informações.

---

**FStudio © 2026**
Desenvolvido com foco em desempenho, privacidade e simplicidade.
