const textEncoder = new TextEncoder();
const voiceFiles = {
  de: ["de-DE_ta.bin", "de-DE_gl0_sg.bin"],
  en: ["en-US_ta.bin", "en-US_lh0_sg.bin"],
};

async function unpack(data) {
  const compressed = Uint8Array.from(atob(data), character => character.charCodeAt(0));
  const stream = new Blob([compressed]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function splitText(text, language) {
  const symbols = language === "de" ? {"<": " kleiner als ", ">": " größer als ", "&": " und "}
    : {"<": " less than ", ">": " greater than ", "&": " and "};
  const words = text.replace(/[<>&]/gu, character => symbols[character]).match(/\S+/gu) ?? [];
  const chunks = [];
  let current = "";
  for (const word of words) {
    if (current.length + word.length > 420 && current) {
      chunks.push(current);
      current = "";
    }
    if (word.length > 420) {
      chunks.push(...(word.match(/.{1,210}/gu) ?? []));
    } else {
      current += current ? ` ${word}` : word;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function picoEncoder(module, resources, Mp3Encoder, text, language, mode) {
  const allocate = length => {
    const pointer = module._malloc(length);
    if (!pointer) throw new Error("Der Speicher für die Sprachausgabe reicht nicht aus.");
    return pointer;
  };
  const putString = (pointer, value) => {
    const bytes = textEncoder.encode(value + "\0");
    module.HEAPU8.set(bytes, pointer);
    return bytes.length;
  };
  const view = () => new DataView(module.HEAPU8.buffer);
  const requireStatus = (status, accepted = [0]) => {
    if (!accepted.includes(status)) throw new Error("Die lokale Stimme konnte den Text nicht verarbeiten.");
  };

  const systemPointer = allocate(4);
  const poolSize = 2500000;
  requireStatus(module._pico_initialize(allocate(poolSize), poolSize, systemPointer));
  const system = view().getUint32(systemPointer, true);
  const voice = allocate(32);
  putString(voice, "Toolkit");
  requireStatus(module._pico_createVoiceDefinition(system, voice));
  for (const [index, bytes] of resources.entries()) {
    const path = `/voice-${index}.bin`;
    module.FS.writeFile(path, bytes);
    const pathPointer = allocate(32);
    putString(pathPointer, path);
    const resourcePointer = allocate(4);
    requireStatus(module._pico_loadResource(system, pathPointer, resourcePointer));
    const resourceName = allocate(64);
    requireStatus(module._pico_getResourceName(system, view().getUint32(resourcePointer, true), resourceName));
    requireStatus(module._pico_addResourceToVoiceDefinition(system, voice, resourceName));
  }
  const enginePointer = allocate(4);
  requireStatus(module._pico_newEngine(system, voice, enginePointer));
  const engine = view().getUint32(enginePointer, true);
  const input = allocate(4096);
  const consumed = allocate(2);
  const produced = allocate(2);
  const dataType = allocate(2);
  const bufferBytes = 8192;
  const output = allocate(bufferBytes);
  const mp3 = mode === "pcm" ? null : new Mp3Encoder(1, 16000, 48);
  const frames = [];
  let total = 0;
  let sounds = false;

  const append = frame => {
    if (!frame.length) return;
    // The encoder reuses its internal buffers between calls.
    frames.push(new Uint8Array(frame));
    total += frame.length;
  };
  const drain = () => {
    // Pico returns 201 while it has samples pending and 200 when idle.
    let status;
    do {
      status = module._pico_getData(engine, output, bufferBytes, produced, dataType);
      requireStatus(status, [200, 201]);
      const length = view().getInt16(produced, true);
      if (length > bufferBytes || length < 0 || length % 2 !== 0) {
        throw new Error("Die lokale Stimme hat ungültige Audiodaten erzeugt.");
      }
      if (length) {
        const samples = new Int16Array(module.HEAPU8.buffer, output, length / 2);
        sounds ||= samples.some(value => Math.abs(value) > 20);
        append(mp3 ? mp3.encodeBuffer(samples) : new Uint8Array(samples.buffer, samples.byteOffset, length));
      }
    } while (status === 201);
  };

  const chunks = splitText(text, language);
  for (const [index, chunk] of chunks.entries()) {
    const length = putString(input, chunk);
    let offset = 0;
    while (offset < length) {
      requireStatus(module._pico_putTextUtf8(engine, input + offset, length - offset, consumed));
      const count = view().getInt16(consumed, true);
      if (count < 1 || count > length - offset) throw new Error("Die lokale Stimme konnte den Text nicht lesen.");
      offset += count;
      drain();
    }
    if ((index + 1) % 8 === 0) self.postMessage({progress: (index + 1) / chunks.length});
  }
  if (mp3) append(mp3.flush());
  if (!total || (!sounds && mode !== "pcm")) throw new Error("Aus diesem Inhalt konnte keine Sprache erzeugt werden.");
  const result = new Uint8Array(total);
  let offset = 0;
  for (const frame of frames) {
    result.set(frame, offset);
    offset += frame.length;
  }
  return result;
}

self.onmessage = async ({data}) => {
  try {
    const {assets, text, language, mode} = data;
    const files = voiceFiles[language];
    if (!files) throw new Error("Für diese Sprache ist keine lokale Stimme verfügbar.");
    const [wasmBinary, ...resources] = await Promise.all([
      unpack(assets["svoxpico.wasm"]), ...files.map(name => unpack(assets[name])),
    ]);
    const module = await createPico({wasmBinary, locateFile: () => "svoxpico.wasm", print() {}, printErr() {}});
    const audio = picoEncoder(module, resources, Mp3Encoder, text, language, mode);
    self.postMessage({[mode === "pcm" ? "pcm" : "mp3"]: audio.buffer}, [audio.buffer]);
  } catch (error) {
    self.postMessage({error: error instanceof Error ? error.message : String(error)});
  }
};
