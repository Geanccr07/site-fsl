(function (raiz) {
  const limpar = (v) => String(v ?? "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, "").replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, "");
  const xml = (v) => limpar(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const linhas = (v) => limpar(v).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  const TABELA = new Uint32Array(256).map((_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n;
  });
  const crc = (b) => {
    let c = 0xffffffff;
    for (let i = 0; i < b.length; i++) c = TABELA[(c ^ b[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };

  function zip(arquivos) {
    const cod = new TextEncoder();
    const partes = [];
    const central = [];
    let pos = 0;
    const bloco = (campos) => {
      const b = new Uint8Array(campos.reduce((s, [t]) => s + t, 0));
      const v = new DataView(b.buffer);
      let p = 0;
      campos.forEach(([t, n]) => {
        if (t === 2) v.setUint16(p, n, true);
        else v.setUint32(p, n, true);
        p += t;
      });
      return b;
    };
    arquivos.forEach(([nome, texto]) => {
      const n = cod.encode(nome);
      const d = cod.encode(texto);
      const c = crc(d);
      const comum = [[2, 20], [2, 2048], [2, 0], [2, 0], [2, 33], [4, c], [4, d.length], [4, d.length], [2, n.length], [2, 0]];
      partes.push(bloco([[4, 0x04034b50], ...comum]), n, d);
      central.push(bloco([[4, 0x02014b50], [2, 20], ...comum, [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]]), n);
      pos += 30 + n.length + d.length;
    });
    const tam = central.reduce((s, b) => s + b.length, 0);
    const tudo = [...partes, ...central, bloco([[4, 0x06054b50], [2, 0], [2, 0], [2, arquivos.length], [2, arquivos.length], [4, tam], [4, pos], [2, 0]])];
    const saida = new Uint8Array(tudo.reduce((s, b) => s + b.length, 0));
    let p = 0;
    tudo.forEach((b) => {
      saida.set(b, p);
      p += b.length;
    });
    return saida;
  }

  const CORES = {
    petroleo: ["1F4E5F", "E9EFF1", "Petróleo"],
    grafite: ["2F353A", "EEF0F1", "Grafite"],
    azul: ["1F4390", "EAEEF7", "Azul"],
    verde: ["1E5B41", "E8F1EC", "Verde"],
    vinho: ["6E2139", "F5ECEF", "Vinho"],
    laranja: ["B83A00", "FDEEE7", "Laranja"],
  };
  const TONS = { bom: ["1E5B41", "E6F2EA"], atencao: ["734500", "FFF1DC"], ruim: ["8C1D18", "FBE9E7"] };
  const CINZA = "566069";
  const LARGURA = 9638;
  const daCor = (doc) => CORES[doc.cor] ?? CORES.petroleo;
  const plano = (v) => limpar(typeof v === "object" && v ? v.texto : v);
  const comprido = (v) => limpar(v).length > 42;

  const run = (t, { n, cor, tam, cheio } = {}) => {
    const rpr = `${cheio ? '<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/>' : ""}${n ? "<w:b/>" : ""}${cor ? `<w:color w:val="${cor}"/>` : ""}${cheio ? '<w:spacing w:val="-6"/>' : ""}${tam ? `<w:sz w:val="${tam * 2}"/><w:szCs w:val="${tam * 2}"/>` : ""}`;
    return `<w:r>${rpr ? `<w:rPr>${rpr}</w:rPr>` : ""}<w:t xml:space="preserve">${xml(t)}</w:t></w:r>`;
  };
  const par = (conteudo, { estilo, junto, antes, depois, recuo, fim } = {}) => {
    const espaco = antes || depois !== undefined ? `<w:spacing${antes ? ` w:before="${antes * 20}"` : ""}${depois !== undefined ? ` w:after="${depois * 20}"` : ""}/>` : "";
    const ppr = `${estilo ? `<w:pStyle w:val="${estilo}"/>` : ""}${junto ? "<w:keepNext/>" : ""}${espaco}${recuo ? '<w:ind w:left="284" w:hanging="284"/>' : ""}${fim ? '<w:jc w:val="right"/>' : ""}`;
    return `<w:p>${ppr ? `<w:pPr>${ppr}</w:pPr>` : ""}${conteudo}</w:p>`;
  };
  const VAO = par("", { estilo: "Espaco" });
  const textos = (v, op = {}) => linhas(v).map((l) => par((op.marcas ? run("•", { n: true, cor: op.cor }) + '<w:r><w:tab/></w:r>' : "") + run(l, op), { estilo: op.estilo, recuo: op.marcas, depois: op.marcas ? 3 : op.depois })).join("") || par("", { estilo: op.estilo });

  const celula = (conteudo, largura, { vao = 1, junta, fundo, borda = {}, meio } = {}) => {
    const lados = ["top", "left", "bottom", "right"].filter((l) => borda[l]).map((l) => `<w:${l} w:val="single" w:sz="${borda[l][0]}" w:space="0" w:color="${borda[l][1]}"/>`).join("");
    return `<w:tc><w:tcPr><w:tcW w:w="${largura}" w:type="dxa"/>${vao > 1 ? `<w:gridSpan w:val="${vao}"/>` : ""}${junta ? `<w:vMerge w:val="${junta}"/>` : ""}${lados ? `<w:tcBorders>${lados}</w:tcBorders>` : ""}${fundo ? `<w:shd w:val="clear" w:color="auto" w:fill="${fundo}"/>` : ""}${meio ? '<w:vAlign w:val="center"/>' : ""}</w:tcPr>${conteudo}</w:tc>`;
  };
  const fileira = (celulas, { altura, topo } = {}) => `<w:tr><w:trPr><w:cantSplit/>${altura ? `<w:trHeight w:val="${altura}" w:hRule="atLeast"/>` : ""}${topo ? "<w:tblHeader/>" : ""}</w:trPr>${celulas.join("")}</w:tr>`;
  const grade = (larguras, fileiras, [cima, lado, baixo] = [80, 0, 80]) => `<w:tbl><w:tblPr><w:tblW w:w="${larguras.reduce((s, l) => s + l, 0)}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="${cima}" w:type="dxa"/><w:left w:w="${lado}" w:type="dxa"/><w:bottom w:w="${baixo}" w:type="dxa"/><w:right w:w="${lado || 200}" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${larguras.map((l) => `<w:gridCol w:w="${l}"/>`).join("")}</w:tblGrid>${fileiras.join("")}</w:tbl>${VAO}`;
  const dividir = (n, total = LARGURA) => Array.from({ length: n }, () => Math.floor(total / n));
  const pares = (itens) => itens.reduce((s, item, i) => {
    if (i % 2) s.at(-1).push(item);
    else s.push([item]);
    return s;
  }, []);
  const TRACO = [4, "CFD6DA"];

  const WORD = {
    titulo: (b) => par(run(b.texto), { estilo: "Heading1" }),
    texto: (b) => textos(b.texto, { marcas: b.marcas }) + (b.marcas ? VAO : ""),
    quebra: () => '<w:p><w:r><w:br w:type="page"/></w:r></w:p>',
    dados(b, _, total) {
      if (b.lista) return grade([Math.round(total * 0.68), total - Math.round(total * 0.68)], b.itens.map(([k, v]) => fileira([celula(par(run(k), { estilo: "Celula" }), Math.round(total * 0.68), { borda: { bottom: TRACO } }), celula(par(run(v, { n: true }), { estilo: "Celula", fim: true }), total - Math.round(total * 0.68), { borda: { bottom: TRACO } })])), [70, 0, 70]);
      const n = total === LARGURA ? 3 : 2;
      const l = dividir(n, total);
      const ficha = ([k, v], vao) => celula(par(run(k, { cor: CINZA, tam: 9 }), { estilo: "Celula", junto: true }) + par(run(v, { n: true, tam: 11 }), { estilo: "Celula" }), l[0] * vao, { vao, borda: v ? {} : { bottom: TRACO } });
      const filas = [];
      let fila = [];
      let usadas = 0;
      const fechar = () => {
        if (usadas) filas.push(fileira([...fila, ...Array.from({ length: n - usadas }, () => celula(par("", { estilo: "Celula" }), l[0]))]));
        fila = [];
        usadas = 0;
      };
      b.itens.forEach((item) => {
        const vao = comprido(item[1]) ? n : limpar(item[1]).length > 24 ? 2 : 1;
        if (usadas + vao > n) fechar();
        fila.push(ficha(item, vao));
        usadas += vao;
      });
      fechar();
      return filas.length ? grade(l, filas, [60, 0, 80]) : "";
    },
    destaque(b, [cor, claro], total) {
      const [texto, fundo] = TONS[b.tom] ?? [cor, claro];
      return grade([total], [fileira([celula(par(run(b.texto, { n: true, cor: texto, tam: 13 }), { estilo: "Celula" }) + (b.apoio ? textos(b.apoio, { estilo: "Celula" }) : ""), total, { fundo })])], [160, 220, 160]);
    },
    numeros(b, [cor, claro], total) {
      const l = dividir(b.itens.length, total);
      return grade(l, [fileira(b.itens.map(([v, k], i) => celula(par(run(v, { n: true, cor, tam: 20 }), { estilo: "Celula", junto: true }) + par(run(k, { cor: "3C464D", tam: 10 }), { estilo: "Celula" }), l[i], { fundo: claro, borda: i < l.length - 1 ? { right: [48, "FFFFFF"] } : {} })))], [150, 200, 150]);
    },
    barras(b, [cor, claro], total) {
      const l = [0.4, 0.43, 0.17].map((x) => Math.floor(total * x));
      return grade(l, b.itens.map(([nome, valor, parte, nota]) => {
        const cheio = Math.max(valor && parte ? 1 : 0, Math.round(Math.min(1, parte) * 20));
        return fileira([
          celula(par(run(nome, { n: true }), { estilo: "Celula" }) + (nota ? par(run(nota, { cor: CINZA, tam: 9 }), { estilo: "Celula" }) : ""), l[0], { meio: true, borda: { bottom: TRACO } }),
          celula(par((cheio ? run("█".repeat(cheio), { cor, tam: 9, cheio: true }) : "") + (cheio < 20 ? run("█".repeat(20 - cheio), { cor: claro, tam: 9, cheio: true }) : ""), { estilo: "Celula" }), l[1], { meio: true, borda: { bottom: TRACO } }),
          celula(par(run(valor, { n: true, tam: 12 }), { estilo: "Celula", fim: true }), l[2], { meio: true, borda: { bottom: TRACO } }),
        ]);
      }), [90, 0, 90]);
    },
    tabela(b, [cor, claro], total) {
      const l = b.larguras.map((x) => Math.round(total * x));
      const conteudo = (v, i) => {
        const pontos = v?.nivel ? par(run("●".repeat(v.nivel) + "○".repeat(v.de - v.nivel), { cor: v.baixa ? TONS.ruim[0] : cor, tam: 9 }), { estilo: "Celula", junto: true }) : "";
        return pontos + textos(plano(v), { estilo: "Celula", n: !i, cor: v?.baixa ? TONS.ruim[0] : undefined });
      };
      return grade(l, [
        fileira(b.cabecalho.map((t, i) => celula(par(run(t, { n: true, cor, tam: 10 }), { estilo: "Celula" }), l[i], { fundo: claro })), { topo: true }),
        ...b.linhas.map((f) => fileira(f.map((v, i) => celula(conteudo(v, i), l[i], { borda: { bottom: TRACO } })), { altura: b.alta ? 680 : 0 })),
      ], [90, 120, 90]);
    },
    etapas(b, [cor], total) {
      const l = dividir(b.itens.length, total);
      return grade(l, [fileira(b.itens.map(([quando, nome, nota], i) => celula(par(run(quando, { n: true, cor, tam: 10 }), { estilo: "Celula" }) + par(run(nome, { n: true, tam: 13 }), { estilo: "Celula" }) + (nota ? par(run(nota, { cor: CINZA, tam: 10 }), { estilo: "Celula" }) : ""), l[i], { borda: { top: [36, cor] } })))], [160, 0, 100]);
    },
    itens(b, _, total) {
      const meia = Math.floor(total / 2);
      return grade([meia, meia], pares(b.itens).map((f) => fileira([0, 1].map((i) => celula(f[i] ? par(run(f[i][0], { n: true, tam: 11.5 }), { estilo: "Celula" }) + (f[i][1] ? textos(f[i][1], { estilo: "Celula", cor: "3C464D" }) : "") : par("", { estilo: "Celula" }), meia, { borda: f[i] ? { top: TRACO } : {} })))), [120, 0, 160]);
    },
    preco(b, [cor, claro], total) {
      const l = [Math.floor(total * 0.38), Math.floor(total * 0.37), Math.floor(total * 0.25)];
      const grande = par(run(b.valor, { n: true, cor: "FFFFFF", tam: 28 }), { estilo: "Celula" }) + par(run(b.rotulo, { cor: "FFFFFF" }), { estilo: "Celula" });
      if (!b.partes.length) return grade([total], [fileira([celula(grande, total, { fundo: cor })])], [200, 260, 200]);
      const lado = ([nome, valor, quando], i) => [
        celula(par(run(nome, { n: true }), { estilo: "Celula" }) + (quando ? par(run(quando, { cor: "3C464D", tam: 10 }), { estilo: "Celula" }) : ""), l[1], { fundo: claro, meio: true, borda: { bottom: [8, "FFFFFF"] } }),
        celula(par(run(valor, { n: true, tam: 12 }), { estilo: "Celula", fim: true }), l[2], { fundo: claro, meio: true, borda: { bottom: [8, "FFFFFF"] } }),
      ];
      return grade(l, b.partes.map((x, i) => fileira([celula(i ? par("", { estilo: "Celula" }) : grande, l[0], { fundo: cor, junta: i ? "continue" : "restart" }), ...lado(x, i)], { altura: 760 })), [140, 220, 140]);
    },
    colunas(b, cores) {
      const meia = Math.floor(LARGURA / 2);
      return grade([meia, meia], [fileira(b.lados.map((blocos) => celula(corpo(blocos, cores, meia - 300) + par("", { estilo: "Espaco" }), meia)))], [0, 0, 0]);
    },
    assinaturas(b, _, total) {
      const n = b.itens.length;
      const vao = 300;
      const cada = Math.floor((total - vao * (n - 1)) / n);
      const l = Array.from({ length: n * 2 - 1 }, (_, i) => (i % 2 ? vao : cada));
      const linha = ([papel, nome]) => celula(par(run(nome || papel, { n: true }), { estilo: "Celula" }) + (nome ? par(run(papel, { cor: CINZA, tam: 10 }), { estilo: "Celula" }) : "") + par(run("Data: ____/____/______", { cor: CINZA, tam: 10 }), { estilo: "Celula" }), cada, { borda: { top: [6, "1A1A1A"] } });
      return par("", { junto: true, antes: 22, depois: 0 }) + grade(l, [fileira(l.map((_, i) => (i % 2 ? celula(par("", { estilo: "Celula" }), vao) : linha(b.itens[i / 2]))))], [80, 0, 0]);
    },
  };
  const corpo = (blocos, cores, total) => blocos.map((b) => WORD[b.tipo](b, cores, total)).join("");

  function docx(doc) {
    const cores = daCor(doc);
    const branco = { cor: "FFFFFF" };
    const faixa = grade([LARGURA], [fileira([celula(
      (doc.marca ? par(run(doc.marca, { n: true, ...branco, tam: doc.capa ? 13 : 11 }), { estilo: "Celula", depois: doc.capa ? 190 : 6 }) : "")
      + par(run(doc.titulo.replace(/ e (?=\S+$)/, " e\u00a0"), { n: true, ...branco, tam: doc.capa ? 36 : 22 }), { estilo: "Title" })
      + (doc.sub ? par(run(doc.sub, { ...branco, tam: doc.capa ? 16 : 12 }), { estilo: "Celula", antes: 6 }) : ""), LARGURA, { fundo: cores[0] })], { altura: doc.capa ? 8200 : 0 })], doc.capa ? [500, 500, 500] : [260, 300, 280]);
    const estilo = (id, nome, ppr, rpr, base) => `<w:style w:type="paragraph" w:styleId="${id}"${id === "Normal" ? ' w:default="1"' : ""}><w:name w:val="${nome}"/>${base ? `<w:basedOn w:val="${base}"/>` : ""}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
    const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    const CAB = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    const OFF = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    const PKG = "http://schemas.openxmlformats.org/package/2006";
    const TIPO = "application/vnd.openxmlformats-officedocument.wordprocessingml";
    const pagina = `<w:r><w:rPr><w:color w:val="${CINZA}"/><w:sz w:val="18"/></w:rPr><w:tab/></w:r><w:fldSimple w:instr=" PAGE ">${run("1", { cor: CINZA, tam: 9 })}</w:fldSimple>`;
    return zip([
      ["[Content_Types].xml", `${CAB}<Types xmlns="${PKG}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${TIPO}.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${TIPO}.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="${TIPO}.footer+xml"/></Types>`],
      ["_rels/.rels", `${CAB}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${OFF}/officeDocument" Target="word/document.xml"/></Relationships>`],
      ["word/_rels/document.xml.rels", `${CAB}<Relationships xmlns="${PKG}/relationships"><Relationship Id="rId1" Type="${OFF}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${OFF}/footer" Target="footer1.xml"/></Relationships>`],
      ["word/styles.xml", `${CAB}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri" w:eastAsia="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault></w:docDefaults>${[
        estilo("Normal", "Normal", '<w:spacing w:after="120" w:line="276" w:lineRule="auto"/>', ""),
        estilo("Title", "Title", '<w:spacing w:after="0" w:line="240" w:lineRule="auto"/>', '<w:b/><w:sz w:val="44"/>', "Normal"),
        estilo("Heading1", "heading 1", '<w:keepNext/><w:spacing w:before="320" w:after="120"/><w:outlineLvl w:val="0"/>', '<w:b/><w:sz w:val="30"/>', "Normal"),
        estilo("Celula", "Celula", '<w:spacing w:after="0" w:line="259" w:lineRule="auto"/>', '<w:sz w:val="21"/>', "Normal"),
        estilo("Espaco", "Espaco", '<w:spacing w:after="0" w:line="160" w:lineRule="exact"/>', '<w:sz w:val="8"/>', "Normal"),
      ].join("")}</w:styles>`],
      ["word/footer1.xml", `${CAB}<w:ftr ${NS}><w:p><w:pPr><w:pStyle w:val="Celula"/><w:tabs><w:tab w:val="right" w:pos="${LARGURA}"/></w:tabs></w:pPr>${run(doc.marca || doc.titulo, { cor: CINZA, tam: 9 })}${pagina}</w:p></w:ftr>`],
      ["word/document.xml", `${CAB}<w:document ${NS}><w:body>${faixa}${corpo(doc.blocos, cores, LARGURA)}${par("", { estilo: "Espaco" })}<w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`],
    ]);
  }

  const juntar = (a, b) => [a, b].filter(Boolean).join(": ");
  const TEXTO = {
    titulo: (b) => [`\n${b.texto.toUpperCase()}`],
    texto: (b) => linhas(b.texto).map((l) => (b.marcas ? `• ${l}` : l)),
    quebra: () => [],
    dados: (b) => b.itens.map(([k, v]) => `${k}: ${limpar(v)}`),
    destaque: (b) => [b.texto, ...linhas(b.apoio)],
    numeros: (b) => b.itens.map(([v, k]) => `${k}: ${v}`),
    barras: (b) => b.itens.map(([nome, valor, , nota]) => [juntar(nome, valor), nota].filter(Boolean).join(". ")),
    tabela: (b) => b.linhas.map((l) => (b.cruzada ? `${plano(l[0])}: ${l.slice(1).map((v, i) => `${b.cabecalho[i + 1]} ${plano(v)}`).join(", ")}` : [l.slice(0, -1).map(plano).filter(Boolean).join(": "), linhas(plano(l.at(-1))).join(" ")].filter(Boolean).join(". "))),
    etapas: (b) => b.itens.map(([quando, nome, nota]) => `${quando}: ${[nome, nota].filter(Boolean).join(", ")}`),
    itens: (b) => b.itens.map(([nome, nota]) => `• ${juntar(nome, linhas(nota).join(" "))}`),
    preco: (b) => [`${b.valor} ${b.rotulo}`, ...b.partes.map(([nome, valor, quando]) => [juntar(nome, valor), quando].filter(Boolean).join(", "))],
    colunas: (b) => b.lados.flatMap((l) => l.flatMap((x) => TEXTO[x.tipo](x))),
    assinaturas: (b) => b.itens.map(([papel, nome]) => `${papel}: ${nome || "____________________"}`),
  };
  const texto = (doc) => [doc.titulo.toUpperCase(), doc.sub, doc.marca, ...doc.blocos.flatMap((b) => TEXTO[b.tipo](b))].filter(Boolean).join("\n");

  const TELA = {
    titulo: (b) => [["p", "fr-doc-secao", b.texto]],
    texto: (b) => (b.marcas ? [["ul", "fr-doc-marcas", linhas(b.texto).map((l) => ["li", "", l])]] : linhas(b.texto).map((l) => ["p", "", l])),
    quebra: () => [["div", "fr-doc-quebra", ""]],
    dados: (b) => [["dl", b.lista ? "fr-doc-lista" : "fr-doc-dados", b.itens.map(([k, v]) => ["div", !b.lista && comprido(v) ? "fr-doc-toda" : "", [["dt", "", k], ["dd", "", limpar(v)]]])]],
    destaque: (b) => [["div", `fr-doc-destaque${b.tom ? ` fr-doc-${b.tom}` : ""}`, [["p", "fr-doc-forte", b.texto], ...linhas(b.apoio).map((l) => ["p", "", l])]]],
    numeros: (b) => [["dl", "fr-doc-numeros", b.itens.map(([v, k]) => ["div", "", [["dt", "", k], ["dd", "", v]]])]],
    barras: (b) => [["ul", "fr-doc-barras", b.itens.map(([nome, valor, parte, nota]) => ["li", "", [
      ["div", "", [["p", "fr-doc-forte", nome], ...(nota ? [["p", "fr-doc-apoio", nota]] : [])]],
      ["span", "fr-doc-barra", [["i", "", "", { style: `width:${Math.round(Math.min(1, Math.max(0, parte)) * 100)}%` }]], { "aria-hidden": "true" }],
      ["p", "fr-doc-valor", valor],
    ]])]],
    tabela: (b) => [["table", b.cruzada ? "fr-doc-cruzada" : "", [
      ["thead", "", [["tr", "", b.cabecalho.map((c, i) => ["th", "", c, { style: `width:${Math.round(b.larguras[i] * 100)}%` }])]]],
      ["tbody", "", b.linhas.map((l) => ["tr", "", l.map((v, i) => ["td", v?.baixa ? "fr-doc-baixa" : "", v?.nivel ? [["span", "fr-doc-nivel", Array.from({ length: v.de }, (_, n) => ["i", n < v.nivel ? "is-cheio" : "", ""]), { "aria-hidden": "true" }], ["span", "", plano(v)]] : plano(v), b.cruzada && i ? { "data-de": b.cabecalho[i] } : undefined])])],
    ]]],
    etapas: (b) => [["ol", "fr-doc-etapas", b.itens.map(([quando, nome, nota]) => ["li", "", [["p", "fr-doc-quando", quando], ["p", "fr-doc-forte", nome], ...(nota ? [["p", "fr-doc-apoio", nota]] : [])]])]],
    itens: (b) => [["ul", "fr-doc-itens", b.itens.map(([nome, nota]) => ["li", "", [["p", "fr-doc-forte", nome], ...linhas(nota).map((l) => ["p", "fr-doc-apoio", l])]])]],
    preco: (b) => [["div", "fr-doc-preco", [
      ["div", "", [["p", "fr-doc-grande", b.valor], ["p", "", b.rotulo]]],
      ...(b.partes.length ? [["ul", "", b.partes.map(([nome, valor, quando]) => ["li", "", [["div", "", [["p", "fr-doc-forte", nome], ...(quando ? [["p", "fr-doc-apoio", quando]] : [])]], ["p", "fr-doc-valor", valor]]])]] : []),
    ]]],
    colunas: (b) => [["div", "fr-doc-colunas", b.lados.map((l) => ["div", "", l.flatMap((x) => TELA[x.tipo](x))])]],
    assinaturas: (b) => [["div", "fr-doc-assinaturas", b.itens.map(([papel, nome]) => ["div", "", [["p", "fr-doc-forte", nome || papel], ...(nome ? [["p", "fr-doc-apoio", papel]] : []), ["p", "fr-doc-apoio", "Data: ____/____/______"]]])]],
  };

  function arvore(doc) {
    const nos = doc.blocos.flatMap((b) => TELA[b.tipo](b));
    if (!doc.titulo) return [["div", doc.mensagem.canal === "email" ? "fr-doc-email" : "fr-doc-zap", nos]];
    return [["div", `fr-doc-faixa${doc.capa ? " fr-doc-capa" : ""}`, [
      ...(doc.marca ? [["p", "fr-doc-marca", doc.marca]] : []),
      ["p", "fr-doc-titulo", doc.titulo],
      ...(doc.sub ? [["p", "fr-doc-sub", doc.sub]] : []),
    ]], ...nos];
  }

  const html = (nos) => nos.map(([tag, classe, c, atributos = {}]) => `<${tag}${classe ? ` class="${classe}"` : ""}${Object.entries(atributos).map(([k, v]) => ` ${k}="${xml(v)}"`).join("")}>${Array.isArray(c) ? html(c) : xml(c)}</${tag}>`).join("");

  function montar(nos) {
    const frag = document.createDocumentFragment();
    nos.forEach(([tag, classe, c, atributos = {}]) => {
      const el = document.createElement(tag);
      if (classe) el.className = classe;
      Object.entries(atributos).forEach(([k, v]) => {
        if (k === "style") el.style.cssText = v;
        else el.setAttribute(k, v);
      });
      if (Array.isArray(c)) el.append(montar(c));
      else el.textContent = c;
      frag.append(el);
    });
    return frag;
  }

  const desenhar = (alvo, doc) => {
    const [cor, claro] = daCor(doc);
    alvo.style.setProperty("--doc", `#${cor}`);
    alvo.style.setProperty("--doc-claro", `#${claro}`);
    alvo.replaceChildren(montar(arvore(doc)));
  };

  const SEMANA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];

  raiz.fslMensagem = {
    dia(iso) {
      const [a, m, d] = iso.split("-");
      return `${SEMANA[new Date(Date.UTC(Number(a), Number(m) - 1, Number(d))).getUTCDay()]}, ${d}/${m}`;
    },
    daEmpresa: (v) => (/^empresa\b/i.test(v) ? `da ${v}` : `da empresa ${v}`),
    montar({ email, nome, quem, empresa, assunto, apresentacao, abertura, itens, fecho, despedida }) {
      const primeiro = nome.split(/\s+/)[0] || "[nome]";
      const inicio = email ? [`Olá, ${primeiro}!`, `${apresentacao} ${abertura}`] : [`Oi, ${primeiro}! ${apresentacao}`, abertura];
      const dados = itens.filter(([, v]) => v);
      const fim = fecho.filter(Boolean);
      const assinatura = email ? [despedida, quem, empresa].filter(Boolean).join("\n") : "";
      const marca = email ? "" : "*";
      const blocos = [{ tipo: "texto", texto: inicio.join("\n") }];
      if (email) blocos.unshift({ tipo: "dados", itens: [["Assunto", assunto]] });
      if (dados.length) blocos.push({ tipo: "dados", itens: dados });
      blocos.push({ tipo: "texto", texto: [...fim, assinatura].filter(Boolean).join("\n") });
      const texto = [...inicio, dados.map(([k, v]) => `${marca}${k}:${marca} ${v}`).join("\n"), ...fim, assinatura].filter(Boolean).join("\n\n");
      return { blocos, mensagem: { canal: email ? "email" : "whatsapp", assunto: email ? assunto : "", texto } };
    },
  };

  raiz.fslNumero = {
    ler(v) {
      const s = String(v ?? "").replace(/[^\d.,]/g, "");
      const n = Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s);
      return Number.isFinite(n) ? n * (/\d\s*mil\b/i.test(v) ? 1000 : 1) : 0;
    },
    dinheiro: (n) => `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`,
    porcento: (n) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: n < 10 ? 2 : 0 })}%`,
  };

  raiz.fslDocumento = {
    docx,
    texto,
    html: (doc) => html(arvore(doc)),
    desenhar,
    CORES,
    nomeArquivo: (v) => limpar(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60),
  };
})(typeof window === "undefined" ? globalThis : window);
